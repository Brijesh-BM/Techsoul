/** In-memory database that counts queries. */
export function createDb({ posts, users, comments }) {
  const db = {
    queries: 0,
    posts: {
      async findByFollower(userId) {
        db.queries++;
        return posts.filter((p) => p.followers.includes(userId));
      },
    },
    users: {
      async findById(id) {
        db.queries++;
        return users.find((u) => u.id === id) ?? null;
      },
      async findByIds(ids) {
        db.queries++;
        return users.filter((u) => ids.includes(u.id));
      },
    },
    comments: {
      async countByPost(postId) {
        db.queries++;
        return comments.filter((c) => c.postId === postId).length;
      },
      /** Map of postId to count. Posts with no comments are absent. */
      async countByPosts(postIds) {
        db.queries++;
        const counts = new Map();
        for (const c of comments) if (postIds.includes(c.postId)) counts.set(c.postId, (counts.get(c.postId) ?? 0) + 1);
        return counts;
      },
    },
  };
  return db;
}
