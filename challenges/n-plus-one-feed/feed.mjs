export async function loadFeed(db, userId) {
  const posts = await db.posts.findByFollower(userId);
  const feed = [];
  for (const post of posts) {
    const author = await db.users.findById(post.authorId);
    const comments = await db.comments.countByPost(post.id);
    feed.push({ id: post.id, title: post.title, author: author ? author.name : null, comments });
  }
  return feed;
}
