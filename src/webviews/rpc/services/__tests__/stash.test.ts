import * as assert from 'assert';
import { Uri } from 'vscode';
import type { GitFileChangeShape } from '@gitlens/git/models/fileChange.js';
import type { GitStatus } from '@gitlens/git/models/status.js';
import { GitStatusFile } from '@gitlens/git/models/statusFile.js';
import { getStashPathsForFileChanges } from '../stash.utils.js';

const repoPath = '/repo';

function row(
	path: string,
	status: GitFileChangeShape['status'],
	staged: boolean,
	originalPath?: string,
): GitFileChangeShape {
	return { repoPath: repoPath, path: path, status: status, staged: staged, originalPath: originalPath };
}

function statusOf(...files: [x: string, y: string, path: string, originalPath?: string][]): GitStatus {
	return {
		files: files.map(
			([x, y, path, originalPath]) =>
				new GitStatusFile(repoPath, x, y, path, Uri.file(`${repoPath}/${path}`), originalPath),
		),
	} as unknown as GitStatus;
}

suite('stash.utils — getStashPathsForFileChanges', () => {
	function noStatus(): Promise<GitStatus | undefined> {
		return Promise.reject(new Error('status should not be read'));
	}

	test('staged rename row stashes both paths without reading status', async () => {
		const paths = await getStashPathsForFileChanges([row('new.txt', 'R', true, 'old.txt')], noStatus);

		assert.deepStrictEqual(paths, ['new.txt', 'old.txt']);
	});

	test('staged copy row stashes only the copy', async () => {
		const paths = await getStashPathsForFileChanges([row('copy.txt', 'C', true, 'src.txt')], noStatus);

		assert.deepStrictEqual(paths, ['copy.txt']);
	});

	test('rows without a rename stash only their own paths', async () => {
		const paths = await getStashPathsForFileChanges(
			[row('b.txt', 'M', true), row('c.txt', 'M', false), row('d.txt', '?', false)],
			noStatus,
		);

		assert.deepStrictEqual(paths, ['b.txt', 'c.txt', 'd.txt']);
	});

	test('unstaged row of a renamed and modified file stashes both paths', async () => {
		const paths = await getStashPathsForFileChanges([row('new.txt', 'M', false, 'old.txt')], () =>
			Promise.resolve(statusOf(['R', 'M', 'new.txt', 'old.txt'])),
		);

		assert.deepStrictEqual(paths, ['new.txt', 'old.txt']);
	});

	test('unstaged row of a copied and modified file stashes only the copy', async () => {
		const paths = await getStashPathsForFileChanges([row('copy.txt', 'M', false, 'src.txt')], () =>
			Promise.resolve(statusOf(['C', 'M', 'copy.txt', 'src.txt'])),
		);

		assert.deepStrictEqual(paths, ['copy.txt']);
	});

	test('both rows of a mixed rename stash each path once', async () => {
		const paths = await getStashPathsForFileChanges(
			[row('new.txt', 'R', true, 'old.txt'), row('new.txt', 'M', false, 'old.txt')],
			() => Promise.resolve(statusOf(['R', 'M', 'new.txt', 'old.txt'])),
		);

		assert.deepStrictEqual(paths, ['new.txt', 'old.txt']);
	});
});
