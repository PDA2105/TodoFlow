import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { createTodoItem } from '../../domain/entities/TodoItem';
import { LocalDexieRepository } from './LocalDexieRepository';
import { TodoFlowDatabase } from './TodoFlowDatabase';

describe('TodoFlowDatabase & LocalDexieRepository', () => {
  const databases: TodoFlowDatabase[] = [];

  function createTestRepo() {
    const testDb = new TodoFlowDatabase(`TodoFlowTestDB_${crypto.randomUUID()}`);
    databases.push(testDb);
    return { testDb, repo: new LocalDexieRepository(testDb) };
  }

  afterEach(async () => {
    while (databases.length > 0) {
      const testDb = databases.pop()!;
      await testDb.delete();
    }
  });

  it('seeds 1 welcome parent task and 2 child tasks on initial populate', async () => {
    const { repo } = createTestRepo();
    const active = await repo.getAllActive();

    expect(active).toHaveLength(3);
    const parents = active.filter((t) => t.parentId === null);
    const children = active.filter((t) => t.parentId !== null);
    expect(parents).toHaveLength(1);
    expect(children).toHaveLength(2);
    expect(children.every((c) => c.parentId === parents[0]?.id)).toBe(true);
  });

  it('soft-deletes parent and all recursive descendants in a single cascade and restores them', async () => {
    const { repo } = createTestRepo();
    const root = createTodoItem({ title: 'Root' });
    const child = createTodoItem({ parentId: root.id, title: 'Child' });
    const grandchild = createTodoItem({ parentId: child.id, title: 'Grandchild' });
    const unrelated = createTodoItem({ title: 'Unrelated' });

    await repo.bulkUpsert([root, child, grandchild, unrelated]);

    const deletedIds = await repo.softDeleteCascade(root.id);
    expect(deletedIds).toHaveLength(3);
    expect(deletedIds).toEqual(expect.arrayContaining([root.id, child.id, grandchild.id]));

    const activeAfterDelete = await repo.getAllActive();
    expect(activeAfterDelete.some((t) => t.id === root.id)).toBe(false);
    expect(activeAfterDelete.some((t) => t.id === child.id)).toBe(false);
    expect(activeAfterDelete.some((t) => t.id === grandchild.id)).toBe(false);
    expect(activeAfterDelete.some((t) => t.id === unrelated.id)).toBe(true);

    await repo.restoreCascade(deletedIds);
    const activeAfterRestore = await repo.getAllActive();
    expect(activeAfterRestore.some((t) => t.id === root.id)).toBe(true);
    expect(activeAfterRestore.some((t) => t.id === child.id)).toBe(true);
    expect(activeAfterRestore.some((t) => t.id === grandchild.id)).toBe(true);
  });

  it('purges only unreferenced orphan attachments', async () => {
    const { testDb, repo } = createTestRepo();
    const keptAttId = crypto.randomUUID();
    const orphanAttId = crypto.randomUUID();

    const todo = createTodoItem({
      title: 'With attachment',
      attachmentIds: [keptAttId],
    });
    await repo.upsert(todo);

    await testDb.attachments.bulkAdd([
      {
        id: keptAttId,
        todoId: todo.id,
        mimeType: 'image/webp',
        sizeBytes: 10,
        blob: new Blob(['kept'], { type: 'image/webp' }),
        createdAt: Date.now(),
      },
      {
        id: orphanAttId,
        todoId: crypto.randomUUID(),
        mimeType: 'image/webp',
        sizeBytes: 12,
        blob: new Blob(['orphan'], { type: 'image/webp' }),
        createdAt: Date.now(),
      },
    ]);

    const purgedCount = await repo.purgeOrphanAttachments();
    expect(purgedCount).toBe(1);

    const remaining = await testDb.attachments.toArray();
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.id).toBe(keptAttId);
  });

  it('lists soft-deleted tasks and permanently deletes them with hardDeleteCascade', async () => {
    const { testDb, repo } = createTestRepo();
    const attId = crypto.randomUUID();
    const parent = createTodoItem({ title: 'Deleted Parent', attachmentIds: [attId] });
    const child = createTodoItem({ parentId: parent.id, title: 'Deleted Child' });
    await repo.bulkUpsert([parent, child]);

    await testDb.attachments.add({
      id: attId,
      todoId: parent.id,
      mimeType: 'image/webp',
      sizeBytes: 8,
      blob: new Blob(['img'], { type: 'image/webp' }),
      createdAt: Date.now(),
    });

    await repo.softDeleteCascade(parent.id);
    const deleted = await repo.getAllDeleted();
    expect(deleted).toHaveLength(2);

    await repo.hardDeleteCascade(parent.id);
    expect(await repo.getAllDeleted()).toHaveLength(0);
    expect(await testDb.attachments.toArray()).toHaveLength(0);
  });

  it('permanently deletes all soft-deleted tasks with hardDeleteAllDeleted', async () => {
    const { repo } = createTestRepo();
    const t1 = createTodoItem({ title: 'Trash 1' });
    const t2 = createTodoItem({ title: 'Trash 2' });
    const active = createTodoItem({ title: 'Active' });
    await repo.bulkUpsert([t1, t2, active]);

    await repo.softDeleteCascade(t1.id);
    await repo.softDeleteCascade(t2.id);
    expect(await repo.getAllDeleted()).toHaveLength(2);

    await repo.hardDeleteAllDeleted();
    expect(await repo.getAllDeleted()).toHaveLength(0);
    const remaining = await repo.getAllActive();
    expect(remaining.some((t) => t.id === active.id)).toBe(true);
  });
});
