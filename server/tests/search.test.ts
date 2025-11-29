import request from "supertest";
import app from "../index";

describe("Search users and posts", () => {
  const uniq = Date.now();
  let token: string;
  let blogId: string;

  beforeAll(async () => {
    const u = await request(app)
      .post("/api/auth/register")
      .send({
        username: `suser${uniq}`,
        email: `suser${uniq}@example.com`,
        password: "Passw0rd!",
        name: "Searcher",
      });
    token = u.body.token;

    const b = await request(app)
      .post("/api/blogs")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: `UniqueTitle${uniq}`,
        content: "Searchable content",
        excerpt: "Ex",
        published: true,
      });
    blogId = b.body.id;
  });

  test("search user by username", async () => {
    const res = await request(app).get(`/api/search/suser${uniq}`).expect(200);
    expect(res.body).toHaveProperty("users");
    expect(Array.isArray(res.body.users)).toBe(true);
    expect(
      res.body.users.find((u: any) => u.username === `suser${uniq}`)
    ).toBeTruthy();
  });

  test("search posts by title", async () => {
    const res = await request(app)
      .get(`/api/search/UniqueTitle${uniq}`)
      .expect(200);
    expect(res.body).toHaveProperty("blogs");
    expect(Array.isArray(res.body.blogs)).toBe(true);
    expect(res.body.blogs.find((p: any) => p.id === blogId)).toBeTruthy();
  });
});
