// Theatre.js throws if a project is created twice with a different config object, which happens
// whenever the room is rebuilt (retry, hot reload). One project per set of timelines, kept globally.
import { getProject, type IProject } from '@theatre/core';

const store = globalThis as typeof globalThis & { __niboTimelines?: Map<string, IProject> };

export function timelines(name: string, state: object): IProject {
  const text = JSON.stringify(state);
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  const id = `${name} ${(hash >>> 0).toString(36)}`;
  const projects = (store.__niboTimelines ??= new Map());
  let project = projects.get(id);
  if (!project) {
    project = getProject(id, { state: state as never });
    projects.set(id, project);
  }
  return project;
}
