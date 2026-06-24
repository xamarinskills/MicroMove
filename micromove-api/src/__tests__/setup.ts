import { jest } from '@jest/globals';

const mockQueryBuilder = {
  select: jest.fn<any>().mockReturnThis(),
  insert: jest.fn<any>().mockReturnThis(),
  update: jest.fn<any>().mockReturnThis(),
  upsert: jest.fn<any>().mockReturnThis(),
  delete: jest.fn<any>().mockReturnThis(),
  eq: jest.fn<any>().mockReturnThis(),
  neq: jest.fn<any>().mockReturnThis(),
  single: jest.fn<any>(),
  maybeSingle: jest.fn<any>(),
};

const mockAuthAdmin = {
  updateUserById: jest.fn<any>(),
  signOut: jest.fn<any>(),
};

const mockAuth = {
  signUp: jest.fn<any>(),
  signInWithPassword: jest.fn<any>(),
  signOut: jest.fn<any>(),
  setSession: jest.fn<any>().mockResolvedValue({ data: { session: {} }, error: null }),
  resetPasswordForEmail: jest.fn<any>(),
  updateUser: jest.fn<any>(),
  getUser: jest.fn<any>(),
  verifyOtp: jest.fn<any>(),
  resend: jest.fn<any>(),
  admin: mockAuthAdmin,
};

const mockClient: any = {
  auth: mockAuth,
  from: jest.fn<any>(() => mockQueryBuilder),
  rpc: jest.fn<any>(),
};
mockClient.schema = jest.fn<any>(() => mockClient);

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn<any>(() => mockClient),
}));

export const mockSupabase = {
  client: mockClient,
  auth: mockAuth,
  admin: mockAuthAdmin,
  db: mockQueryBuilder,
  rpc: mockClient.rpc,
};

beforeEach(() => {
  jest.clearAllMocks();
});
