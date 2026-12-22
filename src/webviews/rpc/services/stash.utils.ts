import type { GitFileChangeShape } from '@gitlens/git/models/fileChange.js';
import type { GitStatus } from '@gitlens/git/models/status.js';
import { getStashPathsForFile } from '../../../commands/stashSave.js';

export async function getStashPathsForFileChanges(
	files: readonly GitFileChangeShape[],
	getStatus: () => Promise<GitStatus | undefined>,
): Promise<string[]> {
	let status: GitStatus | undefined;
	// KEEP: an unstaged row of a mixed file carries its working-tree status, so only status shows a staged rename
	if (files.some(f => !f.staged && f.originalPath != null)) {
		status = await getStatus();
	}

	const paths = new Set<string>();
	for (const f of files) {
		const indexStatus =
			!f.staged && f.originalPath != null ? status?.files.find(s => s.path === f.path)?.indexStatus : undefined;
		for (const p of getStashPathsForFile({ ...f, indexStatus: indexStatus })) {
			paths.add(p);
		}
	}
	return [...paths];
}
