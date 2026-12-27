import mongoose, { Schema, Document } from 'mongoose';

export interface ISystemSettings extends Document {
  key: string;
  windowBefore: number;
  windowAfter: number;
  geoRadius: number;
  qrInterval: number;
  riskThreshold: number;
  fraudThreshold: number;
  vpnBlocking: boolean;
  faceRequired: boolean;
  campusLat: number;
  campusLng: number;
  campusIpRanges: string[];
}

const SystemSettingsSchema = new Schema<ISystemSettings>({
  key: { type: String, required: true, unique: true, default: 'global' },
  windowBefore: { type: Number, default: 10, min: 0, max: 60 },
  windowAfter: { type: Number, default: 5, min: 1, max: 60 },
  geoRadius: { type: Number, default: 100, min: 20, max: 2000 },
  qrInterval: { type: Number, default: 15, min: 5, max: 120 },
  riskThreshold: { type: Number, default: 30, min: 10, max: 90 },
  fraudThreshold: { type: Number, default: 70, min: 20, max: 100 },
  vpnBlocking: { type: Boolean, default: true },
  faceRequired: { type: Boolean, default: true },
  campusLat: { type: Number, default: 28.7041 },
  campusLng: { type: Number, default: 77.1025 },
  campusIpRanges: { type: [String], default: ['192.168.', '10.0.', '172.16.', '127.', '::1'] },
}, { timestamps: true });

const SystemSettings =
  mongoose.models.SystemSettings ||
  mongoose.model<ISystemSettings>('SystemSettings', SystemSettingsSchema);

export interface SystemSettingsDTO {
  windowBefore: number;
  windowAfter: number;
  geoRadius: number;
  qrInterval: number;
  riskThreshold: number;
  fraudThreshold: number;
  vpnBlocking: boolean;
  faceRequired: boolean;
  campusLat: number;
  campusLng: number;
  campusIpRanges: string[];
}

export const DEFAULT_SYSTEM_SETTINGS: SystemSettingsDTO = {
  windowBefore: 10,
  windowAfter: 5,
  geoRadius: 100,
  qrInterval: 15,
  riskThreshold: 30,
  fraudThreshold: 70,
  vpnBlocking: true,
  faceRequired: true,
  campusLat: 28.7041,
  campusLng: 77.1025,
  campusIpRanges: ['192.168.', '10.0.', '172.16.', '127.', '::1'],
};

export async function getSystemSettings(): Promise<SystemSettingsDTO> {
  const doc = await SystemSettings.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global', ...DEFAULT_SYSTEM_SETTINGS } },
    { upsert: true, new: true, lean: true }
  ) as (ISystemSettings & { _id: unknown }) | null;

  if (!doc) return DEFAULT_SYSTEM_SETTINGS;

  return {
    windowBefore: doc.windowBefore ?? DEFAULT_SYSTEM_SETTINGS.windowBefore,
    windowAfter: doc.windowAfter ?? DEFAULT_SYSTEM_SETTINGS.windowAfter,
    geoRadius: doc.geoRadius ?? DEFAULT_SYSTEM_SETTINGS.geoRadius,
    qrInterval: doc.qrInterval ?? DEFAULT_SYSTEM_SETTINGS.qrInterval,
    riskThreshold: doc.riskThreshold ?? DEFAULT_SYSTEM_SETTINGS.riskThreshold,
    fraudThreshold: doc.fraudThreshold ?? DEFAULT_SYSTEM_SETTINGS.fraudThreshold,
    vpnBlocking: doc.vpnBlocking ?? DEFAULT_SYSTEM_SETTINGS.vpnBlocking,
    faceRequired: doc.faceRequired ?? DEFAULT_SYSTEM_SETTINGS.faceRequired,
    campusLat: doc.campusLat ?? DEFAULT_SYSTEM_SETTINGS.campusLat,
    campusLng: doc.campusLng ?? DEFAULT_SYSTEM_SETTINGS.campusLng,
    campusIpRanges: doc.campusIpRanges?.length ? doc.campusIpRanges : DEFAULT_SYSTEM_SETTINGS.campusIpRanges,
  };
}

export default SystemSettings;
