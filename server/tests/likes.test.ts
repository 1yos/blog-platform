import request from "supertest";
import app from "../index";

describe("Likes", () => {
  const uniq = Date.now();
  let token: string;
  let blogId: string;

  beforeAll(async () => {
    const u = await request(app)
      .post("/api/auth/register")
      .send({
        username: `luser${uniq}`,
        email: `luser${uniq}@example.com`,
        password: "Passw0rd!",
        name: "Liker",
      });
    token = u.body.token;

    const b = await request(app)
      .post("/api/blogs")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Blog for likes",
        content: "Text",
        excerpt: "Ex",
        published: true,
      });
    blogId = b.body.id;
  });

  test("like and unlike blog", async () => {
    const like = await request(app)
      .post(`/api/blogs/${blogId}/like`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(like.body).toHaveProperty("id");

    const unlike = await request(app)
      .delete(`/api/blogs/${blogId}/like`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(unlike.body).toHaveProperty("success");
  });
});
