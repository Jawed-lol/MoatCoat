import swaggerUi from 'swagger-ui-express';
import type { Express } from 'express';
import { logger } from './utils/logger.js';

const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'Moat Coat API',
    version: '1.0.0',
    description:
      'Security Header Scanner API - Scan websites for security headers and get graded reports',
    contact: {
      name: 'Moat Coat Team',
      url: 'https://github.com/Jawed-lol/MoatCoat',
    },
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    headers: {
      'X-RateLimit-Limit': {
        description: 'Requests allowed per window for this client',
        schema: { type: 'integer' },
      },
      'X-RateLimit-Remaining': {
        description: 'Requests left in the current window',
        schema: { type: 'integer' },
      },
      'X-RateLimit-Reset': {
        description: 'Unix seconds when the current window ends',
        schema: { type: 'integer' },
      },
    },
    responses: {
      BadRequest: {
        description: 'Invalid input',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: { error: { type: 'string' } },
            },
          },
        },
      },
      RateLimited: {
        description: 'Too many requests: 100 requests/minute per IP',
        headers: {
          'X-RateLimit-Limit': { $ref: '#/components/headers/X-RateLimit-Limit' },
          'X-RateLimit-Remaining': { $ref: '#/components/headers/X-RateLimit-Remaining' },
          'X-RateLimit-Reset': { $ref: '#/components/headers/X-RateLimit-Reset' },
          'Retry-After': {
            description: 'Seconds until the window resets',
            schema: { type: 'integer' },
          },
        },
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                error: { type: 'string' },
                retryAfter: { type: 'integer' },
              },
            },
          },
        },
      },
    },
    schemas: {
      ScanRequest: {
        type: 'object',
        required: ['url'],
        properties: {
          url: {
            type: 'string',
            format: 'uri',
            description: 'URL to scan (must be HTTP/HTTPS)',
            example: 'https://github.com',
          },
        },
      },
      ScanResult: {
        type: 'object',
        properties: {
          url: { type: 'string' },
          scannedAt: { type: 'string', format: 'date-time' },
          grade: { type: 'string', example: 'B+' },
          score: { type: 'integer', example: 88 },
          maxScore: { type: 'integer', example: 100 },
          headers: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                present: { type: 'boolean' },
                value: { type: 'string' },
                status: { type: 'string', enum: ['full', 'partial', 'zero'] },
                score: { type: 'integer' },
                maxScore: { type: 'integer' },
                explanation: { type: 'string' },
                fix: { type: 'string' },
              },
            },
          },
          gradeMessage: { type: 'string' },
          _id: { type: 'string' },
        },
      },
      AuthRegisterRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 },
        },
      },
      AuthLoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              email: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
            },
          },
          accessToken: { type: 'string' },
          expiresIn: { type: 'integer' },
        },
      },
      HistoryResponse: {
        type: 'object',
        properties: {
          scans: {
            type: 'array',
            items: { $ref: '#/components/schemas/ScanResult' },
          },
          total: { type: 'integer' },
          page: { type: 'integer' },
          limit: { type: 'integer' },
          totalPages: { type: 'integer' },
        },
      },
      ScheduleRequest: {
        type: 'object',
        required: ['url', 'frequency'],
        properties: {
          url: { type: 'string', format: 'uri' },
          frequency: { type: 'string', enum: ['daily', 'weekly', 'monthly'] },
        },
      },
      Schedule: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          userId: { type: 'string' },
          url: { type: 'string' },
          frequency: { type: 'string', enum: ['daily', 'weekly', 'monthly'] },
          nextRunAt: { type: 'string', format: 'date-time' },
          lastRunAt: { type: 'string', format: 'date-time' },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CompareResponse: {
        type: 'object',
        properties: {
          scan1: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              url: { type: 'string' },
              grade: { type: 'string' },
              score: { type: 'integer' },
              scannedAt: { type: 'string', format: 'date-time' },
            },
          },
          scan2: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              url: { type: 'string' },
              grade: { type: 'string' },
              score: { type: 'integer' },
              scannedAt: { type: 'string', format: 'date-time' },
            },
          },
          diff: {
            type: 'object',
            properties: {
              gradeDelta: { type: 'string' },
              scoreDelta: { type: 'integer' },
              headers: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    scan1: {
                      type: 'object',
                      properties: {
                        status: { type: 'string' },
                        score: { type: 'integer' },
                      },
                    },
                    scan2: {
                      type: 'object',
                      properties: {
                        status: { type: 'string' },
                        score: { type: 'integer' },
                      },
                    },
                    delta: { type: 'integer' },
                  },
                },
              },
            },
          },
        },
      },
      ShareResponse: {
        type: 'object',
        properties: {
          shareToken: { type: 'string' },
          shareUrl: { type: 'string' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'OK',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string' },
                    timestamp: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/AuthRegisterRequest' },
            },
          },
        },
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '201': {
            description: 'User created',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthResponse' },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '409': { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Login user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/AuthLoginRequest' },
            },
          },
        },
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthResponse' },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        summary: 'Get current user',
        security: [{ bearerAuth: [] }],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Current user',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    user: { $ref: '#/components/schemas/AuthResponse/properties/user' },
                  },
                },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/scan': {
      post: {
        summary: 'Scan a website for security headers',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ScanRequest' },
            },
          },
        },
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Scan completed',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ScanResult' },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '502': { $ref: '#/components/responses/BadGateway' },
        },
      },
    },
    '/api/history': {
      get: {
        summary: "Get user's scan history",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Paginated scan history',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/HistoryResponse' },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/history/{id}': {
      get: {
        summary: 'Get single scan by ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Scan details',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ScanResult' },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/history/chart/{url}': {
      get: {
        summary: 'Get chart data for a URL',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'url', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Chart data points',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      date: { type: 'string', format: 'date-time' },
                      score: { type: 'integer' },
                    },
                  },
                },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/compare': {
      get: {
        summary: 'Compare two scans',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'scanId1', in: 'query', required: true, schema: { type: 'string' } },
          { name: 'scanId2', in: 'query', required: true, schema: { type: 'string' } },
        ],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Comparison result',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CompareResponse' },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/scans/{id}/share': {
      post: {
        summary: 'Generate share link for scan',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Share link generated',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ShareResponse' },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        summary: 'Revoke share link',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Share link revoked',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                  },
                },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/share/{token}': {
      get: {
        summary: 'View shared scan (public)',
        parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Shared scan',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ScanResult' },
              },
            },
          },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/schedules': {
      get: {
        summary: "List user's scheduled scans",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Paginated schedules',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    schedules: { type: 'array', items: { $ref: '#/components/schemas/Schedule' } },
                    total: { type: 'integer' },
                    page: { type: 'integer' },
                    limit: { type: 'integer' },
                    totalPages: { type: 'integer' },
                  },
                },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
        },
      },
      post: {
        summary: 'Create scheduled scan',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ScheduleRequest' },
            },
          },
        },
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '201': {
            description: 'Schedule created',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Schedule' },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/schedules/{id}': {
      get: {
        summary: 'Get schedule by ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Schedule details',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Schedule' },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
      patch: {
        summary: 'Update schedule',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  frequency: { type: 'string', enum: ['daily', 'weekly', 'monthly'] },
                  isActive: { type: 'boolean' },
                },
              },
            },
          },
          responses: {
            '429': { $ref: '#/components/responses/RateLimited' },
            '200': {
              description: 'Schedule updated',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/Schedule' },
                },
              },
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '404': { $ref: '#/components/responses/NotFound' },
          },
        },
      },
      delete: {
        summary: 'Delete schedule',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '429': { $ref: '#/components/responses/RateLimited' },
          '200': {
            description: 'Schedule deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                  },
                },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
    },
  },
  responses: {
    BadRequest: {
      description: 'Bad request',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' },
        },
      },
    },
    Unauthorized: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' },
        },
      },
    },
    Forbidden: {
      description: 'Forbidden',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' },
        },
      },
    },
    NotFound: {
      description: 'Not found',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' },
        },
      },
    },
    Conflict: {
      description: 'Conflict',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' },
        },
      },
    },
    RateLimited: {
      description: 'Rate limited',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' },
        },
      },
    },
    BadGateway: {
      description: 'Bad gateway',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' },
        },
      },
    },
  },
};

export function setupSwagger(app: Express): void {
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, {
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'Moat Coat API Documentation',
    })
  );
  logger.info('Swagger UI available at /api-docs');
}
