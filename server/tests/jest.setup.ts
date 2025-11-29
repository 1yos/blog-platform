/// <reference types="jest" />
import "dotenv/config";

// Increase default timeout for slow DB operations during integration tests
(global as any).jest && jest.setTimeout ? jest.setTimeout(20000) : void 0;
// Additional global setup can be added here (migrations, test DB seeding, etc.)
