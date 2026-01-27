import { INestApplication, HttpStatus } from '@nestjs/common';
import { Connection } from 'mongoose';
import request from 'supertest';

import { setupTestApp, cleanupTest, setupTestAuth } from '../common';
import { UsersService } from '../../src/users/users.service';
import { BooksModule } from '../../src/books/books.module';
import { AuthModule } from '../../src/auth/auth.module';
import { UsersModule } from '../../src/users/users.module';

describe('Books E2E - Admin functionality', () => {
  let app: INestApplication;
  let adminToken: string;
  let connection: Connection;
  let usersService: UsersService;
  let createdBookId: string;

  beforeAll(async () => {
    const { app: testApp, connection: testConnection } = await setupTestApp([
      BooksModule,
      UsersModule,
      AuthModule,
    ]);
    app = testApp;
    connection = testConnection;
    usersService = app.get<UsersService>(UsersService);
    adminToken = await setupTestAuth(app, usersService);
  }, 30000);

  afterAll(async () => {
    await cleanupTest(app, connection);
  }, 15000);

  describe('/books (POST) - Create book', () => {
    it('should create book successfully', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/admin/books')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Test Book',
          author: 'Test Author',
          isbn: '978-3-16-148410-0',
          publishedYear: 2024,
          description: 'A test book for E2E testing',
        })
        .expect(HttpStatus.CREATED)
        .expect((res) => {
          expect(res.body.title).toBe('Test Book');
          expect(res.body.author).toBe('Test Author');
          expect(res.body.isbn).toBe('978-3-16-148410-0');
          expect(res.body.genre).toBe('literature');
          expect(res.body).toHaveProperty('_id');
          expect(res.body).toHaveProperty('createdAt');
          createdBookId = res.body._id;
        });
    });

    it('should fail with duplicate ISBN', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/admin/books')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Another Book',
          author: 'Another Author',
          isbn: '978-3-16-148410-0',
        })
        .expect(HttpStatus.CONFLICT)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.CONFLICT);
          expect(res.body.message).toContain('ISBN already exists');
        });
    });

    it('should fail without required title field', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/admin/books')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          author: 'Test Author',
        })
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
          expect(res.body.message.join(' ')).toContain('title');
        });
    });

    it('should fail without authorization', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/admin/books')
        .send({
          title: 'Unauthorized Book',
          author: 'Test Author',
        })
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/books (GET) - Get all books', () => {
    it('should get all books successfully', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/books')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.data.length).toBeGreaterThan(0);
          expect(res.body.data[0]).toHaveProperty('title');
          expect(res.body.data[0]).toHaveProperty('author');
          expect(res.body.meta).toHaveProperty('total');
          expect(res.body.meta).toHaveProperty('page');
          expect(res.body.meta).toHaveProperty('limit');
          expect(res.body.meta).toHaveProperty('totalPages');
        });
    });

    it('should fail without authorization', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/books')
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });
  describe('/books/:id (GET) - Get book by ID', () => {
    it('should get book by ID successfully', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/admin/books/${createdBookId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body._id).toBe(createdBookId);
          expect(res.body.title).toBe('Test Book');
          expect(res.body.author).toBe('Test Author');
        });
    });

    it('should fail with invalid ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/books/invalid-id-123')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
          expect(res.body.message).toContain('Invalid ID format');
        });
    });

    it('should fail with non-existent ID', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/books/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.NOT_FOUND);
          expect(res.body.message).toContain('Book not found');
        });
    });
    describe('/books/:id (PATCH) - Update book', () => {
      it('should update book successfully', () => {
        return request(app.getHttpServer() as import('http').Server)
          .patch(`/admin/books/${createdBookId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            title: 'Updated Test Book',
            genre: 'mystery',
          })
          .expect(HttpStatus.OK)
          .expect((res) => {
            expect(res.body._id).toBe(createdBookId);
            expect(res.body.title).toBe('Updated Test Book');
            expect(res.body.genre).toBe('mystery');
            expect(res.body.author).toBe('Test Author');
          });
      });

      it('should fail with duplicate ISBN when updating', async () => {
        const response = await request(
          app.getHttpServer() as import('http').Server,
        )
          .post('/admin/books')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            title: 'Second Book',
            author: 'Second Author',
            isbn: '978-1-23-456789-0',
          });
        const secondBookId = response.body._id;

        return request(app.getHttpServer() as import('http').Server)
          .patch(`/admin/books/${secondBookId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            isbn: '978-3-16-148410-0',
          })
          .expect(HttpStatus.CONFLICT)
          .expect((res) => {
            expect(res.body.statusCode).toBe(HttpStatus.CONFLICT);
            expect(res.body.message).toContain('ISBN already exists');
          });
      });
      describe('/books/:id (DELETE) - Remove book', () => {
        it('should remove book successfully', () => {
          return request(app.getHttpServer() as import('http').Server)
            .delete(`/admin/books/${createdBookId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(HttpStatus.NO_CONTENT);
        });

        it('should fail when trying to remove already deleted book', () => {
          return request(app.getHttpServer() as import('http').Server)
            .delete(`/admin/books/${createdBookId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(HttpStatus.NOT_FOUND)
            .expect((res) => {
              expect(res.body.statusCode).toBe(HttpStatus.NOT_FOUND);
              expect(res.body.message).toContain('Book not found');
            });
        });

        it('should fail with invalid ID format', () => {
          return request(app.getHttpServer() as import('http').Server)
            .delete('/admin/books/invalid-id-123')
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(HttpStatus.BAD_REQUEST);
        });
      });
    });
  });
});

describe('Books E2E - User functionality', () => {
  let app: INestApplication;
  let userToken: string;
  let connection: Connection;
  let usersService: UsersService;
  let testBookId: string;

  beforeAll(async () => {
    const { app: testApp, connection: testConnection } = await setupTestApp([
      BooksModule,
      UsersModule,
      AuthModule,
    ]);
    app = testApp;
    connection = testConnection;
    usersService = app.get<UsersService>(UsersService);

    const adminToken = await setupTestAuth(app, usersService);

    await request(app.getHttpServer() as import('http').Server)
      .post('/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'testuser@test.com',
        password: 'user123',
        firstName: 'Test',
        lastName: 'User',
        role: 'user',
      });

    const userLoginResponse = await request(
      app.getHttpServer() as import('http').Server,
    )
      .post('/auth/login')
      .send({
        email: 'testuser@test.com',
        password: 'user123',
      });
    userToken = userLoginResponse.body.accessToken;

    const bookResponse = await request(
      app.getHttpServer() as import('http').Server,
    )
      .post('/admin/books')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'User Test Book',
        author: 'Test Author',
        isbn: '978-1-11-111111-1',
        publishedYear: 2024,
        description: 'A book for user reading tests',
        genre: 'fiction',
      });
    testBookId = bookResponse.body._id;
  }, 30000);

  afterAll(async () => {
    await cleanupTest(app, connection);
  }, 15000);

  describe('/books (GET) - Get all books as user', () => {
    it('should get all books successfully with user token', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/books')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.data.length).toBeGreaterThan(0);
          expect(res.body.data[0]).toHaveProperty('title');
          expect(res.body.data[0]).toHaveProperty('author');
          expect(res.body.data[0]).toHaveProperty('genre');
          expect(res.body.meta).toHaveProperty('total');
          expect(res.body.meta).toHaveProperty('page');
          expect(res.body.meta).toHaveProperty('limit');
          expect(res.body.meta).toHaveProperty('totalPages');
          expect(res.body.meta).toHaveProperty('hasNextPage');
          expect(res.body.meta).toHaveProperty('hasPrevPage');
          expect(res.body.meta.page).toBe(1);
          expect(res.body.meta.limit).toBe(10);
        });
    });

    it('should get all books successfully without authorization (public endpoint)', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/books')
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.data.length).toBeGreaterThan(0);
        });
    });

    it('should get paginated books with custom params', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/books?page=1&limit=5')
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.data.length).toBeLessThanOrEqual(5);
          expect(res.body.meta.page).toBe(1);
          expect(res.body.meta.limit).toBe(5);
        });
    });

    it('should handle pagination defaults', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/books')
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body.meta.page).toBe(1);
          expect(res.body.meta.limit).toBe(10);
        });
    });

    it('should fail with user trying to access admin endpoint', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/admin/books')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });
  });

  describe('/books/:id (GET) - Get book by ID as user', () => {
    it('should get book by ID successfully with user token', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/books/${testBookId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body._id).toBe(testBookId);
          expect(res.body.title).toBe('User Test Book');
          expect(res.body.author).toBe('Test Author');
          expect(res.body.genre).toBe('fiction');
        });
    });

    it('should fail with invalid ID format', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/books/invalid-id-123')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.BAD_REQUEST)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
          expect(res.body.message).toContain('Invalid ID format');
        });
    });

    it('should fail with non-existent ID', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get('/books/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.NOT_FOUND)
        .expect((res) => {
          expect(res.body.statusCode).toBe(HttpStatus.NOT_FOUND);
          expect(res.body.message).toContain('Book not found');
        });
    });

    it('should get book by ID successfully without authorization (public endpoint)', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/books/${testBookId}`)
        .expect(HttpStatus.OK)
        .expect((res) => {
          expect(res.body._id).toBe(testBookId);
          expect(res.body.title).toBe('User Test Book');
        });
    });

    it('should fail with user trying to access admin endpoint', () => {
      return request(app.getHttpServer() as import('http').Server)
        .get(`/admin/books/${testBookId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });
  });

  describe('User should not have access to admin book endpoints', () => {
    it('should fail when user tries to create book', () => {
      return request(app.getHttpServer() as import('http').Server)
        .post('/admin/books')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Unauthorized Book',
          author: 'Test Author',
        })
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should fail when user tries to update book', () => {
      return request(app.getHttpServer() as import('http').Server)
        .patch(`/admin/books/${testBookId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Updated Title',
        })
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should fail when user tries to delete book', () => {
      return request(app.getHttpServer() as import('http').Server)
        .delete(`/admin/books/${testBookId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(HttpStatus.FORBIDDEN);
    });
  });
});
