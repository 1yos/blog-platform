import request from "supertest";
import app from "../index";

describe("Blogs CRUD and auth", () => {
  const uniq = Date.now();
  let tokenA: string;
  let tokenB: string;
  let blogId: string;

  beforeAll(async () => {
    const a = await request(app)
      .post("/api/auth/register")
      .send({
        username: `author${uniq}`,
        email: `author${uniq}@example.com`,
        password: "Passw0rd!",
        name: "Author",
      });
    tokenA = a.body.token;

    const b = await request(app)
      .post("/api/auth/register")
      .send({
        username: `other${uniq}`,
        email: `other${uniq}@example.com`,
        password: "Passw0rd!",
        name: "Other",
      });
    tokenB = b.body.token;
  });

  test("create blog as author", async () => {
    const res = await request(app)
      .post("/api/blogs")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        title: "Test Blog",
        content: "Hello world",
        excerpt: "Hello",
        published: true,
      })
      .expect(201);

    expect(res.body).toHaveProperty("id");
    blogId = res.body.id;
  });

  test("read blog is accessible", async () => {
    const res = await request(app).get(`/api/blogs/${blogId}`).expect(200);
    expect(res.body.id).toBe(blogId);
    expect(res.body.title).toBe("Test Blog");
  });

  test("other user cannot update blog", async () => {
    await request(app)
      .patch(`/api/blogs/${blogId}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ title: "Hacked" })
      .expect(403);
  });

  test("author can update blog", async () => {
    const res = await request(app)
      .patch(`/api/blogs/${blogId}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ title: "Updated Title" })
      .expect(200);

    expect(res.body.title).toBe("Updated Title");
  });

  test("author can delete blog", async () => {
    await request(app)
      .delete(`/api/blogs/${blogId}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .expect(200);

    await request(app).get(`/api/blogs/${blogId}`).expect(404);
  });
});
