import { encrypt, decrypt } from '../../utils/encryption';

describe('Encryption Utility', () => {
  it('should encrypt and decrypt text successfully', () => {
    const text = 'my-super-secret-token-12345';
    const encrypted = encrypt(text);
    
    expect(encrypted).not.toBe(text);
    expect(encrypted.split(':')).toHaveLength(3);
    
    const decrypted = decrypt(encrypted);
    expect(decrypted).toBe(text);
  });

  it('should handle empty input', () => {
    expect(encrypt('')).toBe('');
    expect(decrypt('')).toBe('');
  });

  it('should throw an error if decrypting invalid format', () => {
    expect(() => decrypt('invalidformat')).toThrow('Invalid encrypted text format');
  });

  it('should throw error on tampered data', () => {
    const text = 'secret-data';
    const encrypted = encrypt(text);
    const parts = encrypted.split(':');
    // Tamper with the encrypted content
    parts[1] = parts[1].replace(/./g, 'a'); 
    
    const tampered = parts.join(':');
    expect(() => decrypt(tampered)).toThrow();
  });
});
