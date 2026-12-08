import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Activity input is required');
  const { userId, teamId, type, minutes } = input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };

  if (!isObjectId(userId) || !isObjectId(teamId)) throw httpError(400, 'Valid userId and teamId are required');
  if (typeof type !== 'string' || !type.trim()) throw httpError(400, 'Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) throw httpError(400, 'Minutes must be a positive number');

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw httpError(400, 'Team input is required');
  const { name, mascot, members } = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof name !== 'string' || !name.trim()) throw httpError(400, 'Team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) throw httpError(400, 'Team mascot is required');

  const memberIds = Array.isArray(members) ? members.filter(isObjectId) : [];
  if (Array.isArray(members) && memberIds.length !== members.length) throw httpError(400, 'Team members must be valid user IDs');
  if (memberIds.length > 0) {
    const existingCount = await User.countDocuments({ _id: { $in: memberIds } });
    if (existingCount !== memberIds.length) throw httpError(404, 'One or more team members were not found');
  }

  return (await Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds })).toObject();
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const totalByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry.totalPoints]));

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totalByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail });
  if (!user) throw httpError(404, 'User not found');

  const recent = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(1).lean();
  const recentType = recent[0]?.type?.toLowerCase().trim();
  const focus = recentType === 'strength'
    ? 'strength'
    : recentType === 'run' || recentType === 'cycle'
      ? 'endurance'
      : user.fitnessGoal;

  const match = await Workout.findOne({ focus }).lean();
  if (match) {
    return [{
      ...match,
      reason: recentType
        ? `Matched from recent ${recentType} activity`
        : `Matched your ${focus} fitness goal`,
    }];
  }

  const fallback = await Workout.find().limit(1).lean();
  return fallback.map((workout) => ({
    ...workout,
    reason: `Matched your ${focus} fitness goal`,
  }));
}

export { User };
