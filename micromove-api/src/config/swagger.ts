import swaggerJsdoc from 'swagger-jsdoc';
import pregeneratedSpec from './swagger-spec.json';

export const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'MicroMove API',
      version: '1.0.0',
      description: 'Complete backend API for MicroMove wellness SaaS. All authenticated endpoints require a Supabase JWT Bearer token.',
    },
    servers: [
      {
        url: '/api',
        description: 'API base path',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Supabase JWT from POST /api/auth/signin response',
        },
      },
      schemas: {
        ApiSuccess: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { type: 'object' },
            message: { type: 'string', example: 'Operation completed successfully' },
            timestamp: { type: 'string', format: 'date-time' }
          }
        },
        ApiSuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { type: 'object' },
            message: { type: 'string', example: 'Operation completed successfully' },
            timestamp: { type: 'string', format: 'date-time' }
          }
        },
        ApiError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: { type: 'string', example: 'Error message' },
            code: { type: 'string', example: 'ERROR_CODE' },
            timestamp: { type: 'string', format: 'date-time' }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: { type: 'string', example: 'Error message' },
            code: { type: 'string', example: 'ERROR_CODE' },
            timestamp: { type: 'string', format: 'date-time' }
          }
        },
        Pagination: { type: 'object' },
        UserProfile: { type: 'object' },
        UserSettings: { type: 'object' },
        UserStreak: { type: 'object' },
        UserOnboarding: { type: 'object' },
        Exercise: { type: 'object' },
        ExerciseWithMedia: { type: 'object' },
        ExerciseCategory: { type: 'object' },
        ExerciseFavourite: { type: 'object' },
        ScheduledSession: { type: 'object' },
        SessionExercise: { type: 'object' },
        WorkoutPlan: { type: 'object' },
        ProgressLog: { type: 'object' },
        UserMetric: { type: 'object' },
        Goal: { type: 'object' },
        Condition: { type: 'object' },
        UserCondition: { type: 'object' },
        Badge: { type: 'object' },
        UserBadge: { type: 'object' },
        Leaderboard: { type: 'object' },
        ProgramTemplate: { type: 'object' },
        ProgramAssignment: { type: 'object' },
        Team: { type: 'object' },
        TeamMember: { type: 'object' },
        TeamStats: { type: 'object' },
        SubscriptionPlan: { type: 'object' },
        Subscription: { type: 'object' },
        Invoice: { type: 'object' },
        PaymentMethod: { type: 'object' },
        DashboardResponse: { type: 'object' },
        DashboardStats: { type: 'object' },
        NextSession: { type: 'object' },
        HealthScore: { type: 'object' },
        WeeklyProgressEntry: { type: 'object' },
        PainTrendEntry: { type: 'object' },
        PainTrackerEntry: { type: 'object' },
        StreakCalendar: { type: 'object' },
      },
    },
    tags: [
      { name: 'Authentication' },
      { name: 'Dashboard' },
      { name: 'Exercises' },
      { name: 'Schedule' },
      { name: 'Conditions' },
      { name: 'Progress' },
      { name: 'Badges' },
      { name: 'Challenges' },
      { name: 'Teams' },
      { name: 'Settings' },
      { name: 'Billing' },
      { name: 'Webhooks' }
    ]
  },
  apis: process.env.NODE_ENV === 'production'
    ? ['./dist/routes/**/*.js']
    : ['./src/routes/**/*.ts'],
};

let spec: any = pregeneratedSpec;
if (!spec.paths || Object.keys(spec.paths).length === 0) {
  try {
    spec = swaggerJsdoc(swaggerOptions);
  } catch (err) {
    console.error('Failed to generate Swagger spec:', err);
  }
}

export const swaggerSpec = spec;

