import { IVerificationStep } from '@/models/Attendance';
import { DEFAULT_SYSTEM_SETTINGS, SystemSettingsDTO } from '@/models/SystemSettings';

export interface FraudCheckInput {
  studentId: string;
  deviceId?: string;
  browserFingerprint?: string;
  ipAddress?: string;
  gpsLat?: number;
  gpsLng?: number;
  submittedAt: Date;
  recentAttendanceByDevice?: number;
  recentAttendanceByIP?: number;
  recentAttendanceByGPS?: number;
  timeSinceWindowOpen?: number;
  settings?: Partial<SystemSettingsDTO>;
}

export interface FraudCheckResult {
  riskScore: number;
  status: 'clean' | 'suspicious' | 'fraud';
  flags: string[];
  trustScoreDeduction: number;
  verificationStep: IVerificationStep;
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dPhi = ((lat2 - lat1) * Math.PI) / 180;
  const dLambda = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dPhi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isCampusIP(ip: string, ranges: string[] = DEFAULT_SYSTEM_SETTINGS.campusIpRanges): boolean {
  if (!ip || ip === 'unknown') return true;
  return ranges.some(range => ip.startsWith(range));
}

export function isWithinCampus(
  lat: number,
  lng: number,
  campusLat: number = DEFAULT_SYSTEM_SETTINGS.campusLat,
  campusLng: number = DEFAULT_SYSTEM_SETTINGS.campusLng,
  geoRadius: number = DEFAULT_SYSTEM_SETTINGS.geoRadius
): boolean {
  return haversineDistance(lat, lng, campusLat, campusLng) <= geoRadius;
}

export function runFraudCheck(input: FraudCheckInput): FraudCheckResult {
  const cfg = { ...DEFAULT_SYSTEM_SETTINGS, ...input.settings };
  let riskScore = 0;
  const flags: string[] = [];

  if ((input.recentAttendanceByDevice ?? 0) > 0) {
    riskScore += 40;
    flags.push('Device shared across multiple users');
  }

  if ((input.recentAttendanceByIP ?? 0) > 5) {
    riskScore += 20;
    flags.push('High IP cluster — possible proxy/sharing');
  }

  if ((input.recentAttendanceByGPS ?? 0) > 8) {
    riskScore += 15;
    flags.push('GPS cluster — possible location spoofing');
  }

  if ((input.timeSinceWindowOpen ?? 999) < 5) {
    riskScore += 25;
    flags.push('Suspiciously fast submission');
  }

  if (cfg.vpnBlocking && input.ipAddress && !isCampusIP(input.ipAddress, cfg.campusIpRanges)) {
    riskScore += 15;
    flags.push('Non-campus IP address detected');
  }

  if (
    input.gpsLat !== undefined &&
    input.gpsLng !== undefined &&
    !isWithinCampus(input.gpsLat, input.gpsLng, cfg.campusLat, cfg.campusLng, cfg.geoRadius)
  ) {
    riskScore += 30;
    flags.push(`Location outside ${cfg.geoRadius}m campus boundary`);
  }

  const capped = Math.min(riskScore, 100);

  let status: FraudCheckResult['status'] = 'clean';
  if (capped >= cfg.fraudThreshold) status = 'fraud';
  else if (capped >= cfg.riskThreshold) status = 'suspicious';

  const trustDeduction = status === 'fraud' ? 30 : status === 'suspicious' ? 10 : 0;

  return {
    riskScore: capped,
    status,
    flags,
    trustScoreDeduction: trustDeduction,
    verificationStep: {
      step: 'Fraud Check',
      status: status === 'clean' ? 'pass' : 'fail',
      detail: flags.length > 0 ? flags.join('; ') : 'All clear',
    },
  };
}
