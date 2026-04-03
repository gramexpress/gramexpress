import { Schema, model } from 'mongoose';

const agentLogSchema = new Schema(
  {
    _id: { type: String, required: true },
    agent: { type: String, required: true },
    action: { type: String, required: true },
    confidence: { type: Number, required: true },
    escalated: { type: Boolean, default: false },
    input: { type: Schema.Types.Mixed, default: {} },
    output: { type: Schema.Types.Mixed, default: {} },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

export const AgentLogModel = model('AgentLog', agentLogSchema);
