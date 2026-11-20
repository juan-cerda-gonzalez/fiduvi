import { PropertyBinding } from 'three';
import type { KeyframeTrack, Object3D } from 'three';

import { DISPLAY_POSE_CLIP_NAME } from '../../domain/petModelContract';

export type DisplayPoseResult = {
  /** True when the model has a `Pose_Display` clip and its tracks were written. */
  readonly applied: boolean;
  /** Tracks that could not be applied; the rest of the pose is still applied. */
  readonly issues: readonly string[];
};

const POSE_PROPERTIES = ['position', 'quaternion', 'scale'] as const;
type PoseProperty = (typeof POSE_PROPERTIES)[number];

function isPoseProperty(name: string): name is PoseProperty {
  return (POSE_PROPERTIES as readonly string[]).includes(name);
}

/** The value of a track at t = 0 (the single keyframe of a pose clip). */
function sampleAtStart(track: KeyframeTrack): number[] {
  return Array.from(track.createInterpolant().evaluate(0));
}

function applyTrack(root: Object3D, track: KeyframeTrack): string | undefined {
  const { nodeName, propertyName } = PropertyBinding.parseTrackName(track.name);
  const node = root.getObjectByName(nodeName);
  if (node === undefined) {
    return `Display pose track targets the missing node "${nodeName}"`;
  }
  if (!isPoseProperty(propertyName)) {
    return `Display pose track "${track.name}" animates an unsupported property`;
  }
  node[propertyName].fromArray(sampleAtStart(track));
  return undefined;
}

/**
 * Writes the relaxed display pose of a model instance once: samples the `Pose_Display` clip at
 * t = 0 and sets the transforms of the instance's own bones. No animation mixer and no per-frame
 * work. A model without the clip keeps its bind pose. Never throws.
 */
export function applyDisplayPose(root: Object3D | null | undefined): DisplayPoseResult {
  if (root === null || root === undefined) {
    return { applied: false, issues: ['The model scene is missing'] };
  }
  const clip = root.animations.find((candidate) => candidate.name === DISPLAY_POSE_CLIP_NAME);
  if (clip === undefined) {
    return { applied: false, issues: [] };
  }
  const issues: string[] = [];
  clip.tracks.forEach((track) => {
    try {
      const issue = applyTrack(root, track);
      if (issue !== undefined) {
        issues.push(issue);
      }
    } catch (error) {
      issues.push(`Display pose track "${track.name}" failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  });
  root.updateMatrixWorld(true);
  return { applied: true, issues };
}
