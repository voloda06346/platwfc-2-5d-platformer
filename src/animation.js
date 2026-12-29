const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Procedural grounded gait for the rounded PLATWFC avatar rig.
 * Angles are radians and are deliberately independent of Three.js.
 */
export function createRunPose(speed, phase, grounded = true) {
  const safeSpeed = Number.isFinite(speed) ? clamp(speed, 0, 26) : 0;
  const safePhase = Number.isFinite(phase) ? phase : 0;
  const runBlend = grounded ? clamp(safeSpeed / 6.3, 0, 1) : 0;
  const sprintBlend = grounded ? clamp((safeSpeed - 5.2) / 4.2, 0, 1) : 0;

  const leftStride = Math.sin(safePhase);
  const rightStride = Math.sin(safePhase + Math.PI);
  const stridePower = 0.76 + sprintBlend * 0.2;
  const kneePower = 0.86 + sprintBlend * 0.2;

  const leftKneeLift = Math.max(0, Math.sin(safePhase + 0.22)) * kneePower;
  const rightKneeLift = Math.max(0, Math.sin(safePhase + Math.PI + 0.22)) * kneePower;
  const leftElbowDrive = Math.max(0, Math.cos(safePhase - 0.25));
  const rightElbowDrive = Math.max(0, Math.cos(safePhase + Math.PI - 0.25));

  const verticalBounce = Math.abs(Math.sin(safePhase * 2));
  const hipSway = Math.cos(safePhase * 2) * 0.026 * runBlend;
  const shoulderCounter = Math.sin(safePhase) * 0.055 * runBlend;

  return {
    runBlend,
    sprintBlend,
    pelvisY: 0.88 + verticalBounce * 0.046 * runBlend,
    spineX: -0.035 - 0.19 * sprintBlend,
    chestX: Math.sin(safePhase * 2 + 0.35) * 0.022 * runBlend,
    headX: -0.025 * sprintBlend,
    headY: -shoulderCounter * 0.16,
    headZ: -hipSway * 0.48,

    pelvisYRotation: shoulderCounter,
    pelvisZRotation: hipSway,
    spineYRotation: -shoulderCounter * 0.62,
    spineZRotation: -hipSway * 0.52,
    chestYRotation: -shoulderCounter * 0.48,
    chestZRotation: -hipSway * 0.36,

    leftUpperLegX: leftStride * stridePower * runBlend || 0,
    rightUpperLegX: rightStride * stridePower * runBlend || 0,
    leftLowerLegX: -leftKneeLift * runBlend + Math.max(0, -leftStride) * 0.1 * runBlend,
    rightLowerLegX: -rightKneeLift * runBlend + Math.max(0, -rightStride) * 0.1 * runBlend,

    leftFootX: (-0.045 - Math.max(0, leftStride) * 0.2 + Math.max(0, -leftStride) * 0.08) * runBlend,
    rightFootX: (-0.045 - Math.max(0, rightStride) * 0.2 + Math.max(0, -rightStride) * 0.08) * runBlend,

    leftUpperArmX: -leftStride * (0.58 + sprintBlend * 0.08) * runBlend - 0.055,
    rightUpperArmX: -rightStride * (0.58 + sprintBlend * 0.08) * runBlend - 0.055,
    leftLowerArmX: -0.16 - (0.12 + leftElbowDrive * 0.2 + sprintBlend * 0.08) * runBlend,
    rightLowerArmX: -0.16 - (0.12 + rightElbowDrive * 0.2 + sprintBlend * 0.08) * runBlend,
    leftUpperArmZ: -0.045 - sprintBlend * 0.025,
    rightUpperArmZ: 0.045 + sprintBlend * 0.025
  };
}
