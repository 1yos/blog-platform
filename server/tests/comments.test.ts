import request from "supertest";
import app from "../index";

describe("Comments lifecycle", () => {
  const uniq = Date.now();
  let token: string;
  let blogId: string;
  let commentId: string;

  beforeAll(async () => {
    const u = await request(app)
      .post("/api/auth/register")
      .send({
        username: `cuser${uniq}`,
        email: `cuser${uniq}@example.com`,
        password: "Passw0rd!",
        name: "Commenter",
      });
    token = u.body.token;

    const b = await request(app)
      .post("/api/blogs")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Blog for comments",
        content: "Text",
        excerpt: "Ex",
        published: true,
      });
    blogId = b.body.id;
  });

  test("create comment", async () => {
    const res = await request(app)
      .post(`/api/blogs/${blogId}/comments`)
      .set("Authorization", `Bearer ${token}`)
      .send({ content: "Nice post" })
      .expect(201);

    expect(res.body).toHaveProperty("id");
    commentId = res.body.id;
  });

  test("edit comment only by owner", async () => {
    await request(app)
      .patch(`/api/comments/${commentId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ content: "Edited" })
      .expect(200);

    // creating another user
    const other = await request(app)
      .post("/api/auth/register")
      .send({
        username: `cother${uniq}`,
        email: `cother${uniq}@example.com`,
        password: "Passw0rd!",
        name: "Other",
      });

    await request(app)
      .patch(`/api/comments/${commentId}`)
      .set("Authorization", `Bearer ${other.body.token}`)
      .send({ content: "Malicious" })
      .expect(404);
  });

  test("delete comment by owner", async () => {
    await request(app)
      .delete(`/api/comments/${commentId}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
  });
});
