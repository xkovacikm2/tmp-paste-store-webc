import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  listKeys,
  getKey,
  createKey,
  updateKey,
  deleteKey,
  type ApiError,
  type KeyEntry,
} from '../src/api-client';

describe('API Client', () => {
  beforeEach(() => {
    // Clear any previous mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('listKeys', () => {
    it('should return an array of KeyEntry objects with keys from the response', async () => {
      const mockData = { key1: 'value1', key2: 'value2', key3: 'value3' };
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify(mockData), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await listKeys();

      expect(result).toEqual<KeyEntry[]>([
        { key: 'key1' },
        { key: 'key2' },
        { key: 'key3' },
      ]);
    });

    it('should handle an empty response', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify({}), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await listKeys();

      expect(result).toEqual([]);
    });

    it('should throw ApiError on non-ok response', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 500 }),
      );

      await expect(listKeys()).rejects.toMatchObject<Partial<ApiError>>({
        status: 0,
        message: expect.stringContaining('HTTP 500'),
      });
    });

    it('should throw ApiError on fetch failure', async () => {
      vi.spyOn(global, 'fetch').mockRejectedValueOnce(
        new Error('Network error'),
      );

      await expect(listKeys()).rejects.toMatchObject<Partial<ApiError>>({
        status: 0,
        message: 'Network error',
      });
    });

    it('should call fetch with the correct endpoint', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(JSON.stringify({}), { status: 200 }),
        );

      await listKeys();

      expect(fetchSpy).toHaveBeenCalledWith('/api/');
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('getKey', () => {
    it('should return the value of a key as plain text', async () => {
      const mockValue = 'Hello, World!';
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(mockValue, { status: 200 }),
      );

      const result = await getKey('mykey');

      expect(result).toBe(mockValue);
    });

    it('should handle keys with special characters using encodeURIComponent', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response('value', { status: 200 }),
        );

      await getKey('key/with spaces');

      expect(fetchSpy).toHaveBeenCalledWith('/api/key%2Fwith%20spaces');
    });

    it('should throw ApiError with 404 status when key not found', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 404 }),
      );

      await expect(getKey('nonexistent')).rejects.toMatchObject<ApiError>({
        status: 404,
        message: 'Key "nonexistent" not found',
      });
    });

    it('should throw ApiError on other HTTP errors', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 500 }),
      );

      await expect(getKey('mykey')).rejects.toMatchObject<Partial<ApiError>>({
        status: 0,
        message: expect.stringContaining('HTTP 500'),
      });
    });

    it('should throw ApiError on fetch failure', async () => {
      vi.spyOn(global, 'fetch').mockRejectedValueOnce(
        new Error('Connection refused'),
      );

      await expect(getKey('mykey')).rejects.toMatchObject<Partial<ApiError>>({
        status: 0,
        message: 'Connection refused',
      });
    });

    it('should call fetch with the correct endpoint', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response('value', { status: 200 }),
        );

      await getKey('testkey');

      expect(fetchSpy).toHaveBeenCalledWith('/api/testkey');
    });
  });

  describe('createKey', () => {
    it('should create a new key with value', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(null, { status: 201 }),
        );

      await createKey('newkey', 'newvalue');

      expect(fetchSpy).toHaveBeenCalledWith('/api/newkey', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: 'newvalue',
      });
    });

    it('should throw ApiError with 409 status when key already exists', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 409 }),
      );

      await expect(createKey('existing', 'value')).rejects.toMatchObject<
        ApiError
      >({
        status: 409,
        message: 'Key "existing" already exists',
      });
    });

    it('should throw ApiError on other HTTP errors', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 500 }),
      );

      await expect(createKey('key', 'value')).rejects.toMatchObject<
        Partial<ApiError>
      >({
        status: 0,
        message: expect.stringContaining('HTTP 500'),
      });
    });

    it('should throw ApiError on fetch failure', async () => {
      vi.spyOn(global, 'fetch').mockRejectedValueOnce(
        new Error('Network timeout'),
      );

      await expect(createKey('key', 'value')).rejects.toMatchObject<
        Partial<ApiError>
      >({
        status: 0,
        message: 'Network timeout',
      });
    });

    it('should encode special characters in key', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(null, { status: 201 }),
        );

      await createKey('key/with spaces', 'value');

      expect(fetchSpy).toHaveBeenCalledWith('/api/key%2Fwith%20spaces', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: 'value',
      });
    });

    it('should handle empty values', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(null, { status: 201 }),
        );

      await createKey('emptykey', '');

      expect(fetchSpy).toHaveBeenCalledWith('/api/emptykey', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: '',
      });
    });
  });

  describe('updateKey', () => {
    it('should update an existing key with new value', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(null, { status: 200 }),
        );

      await updateKey('existing', 'newvalue');

      expect(fetchSpy).toHaveBeenCalledWith('/api/existing', {
        method: 'PUT',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: 'newvalue',
      });
    });

    it('should throw ApiError with 404 status when key not found', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 404 }),
      );

      await expect(updateKey('nonexistent', 'value')).rejects.toMatchObject<
        ApiError
      >({
        status: 404,
        message: 'Key "nonexistent" not found',
      });
    });

    it('should throw ApiError on other HTTP errors', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 500 }),
      );

      await expect(updateKey('key', 'value')).rejects.toMatchObject<
        Partial<ApiError>
      >({
        status: 0,
        message: expect.stringContaining('HTTP 500'),
      });
    });

    it('should throw ApiError on fetch failure', async () => {
      vi.spyOn(global, 'fetch').mockRejectedValueOnce(
        new Error('Server unreachable'),
      );

      await expect(updateKey('key', 'value')).rejects.toMatchObject<
        Partial<ApiError>
      >({
        status: 0,
        message: 'Server unreachable',
      });
    });

    it('should encode special characters in key', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(null, { status: 200 }),
        );

      await updateKey('key?query=value', 'content');

      expect(fetchSpy).toHaveBeenCalledWith('/api/key%3Fquery%3Dvalue', {
        method: 'PUT',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: 'content',
      });
    });

    it('should handle large values', async () => {
      const largeValue = 'x'.repeat(1000000);
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(null, { status: 200 }),
        );

      await updateKey('key', largeValue);

      expect(fetchSpy).toHaveBeenCalledWith('/api/key', {
        method: 'PUT',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: largeValue,
      });
    });
  });

  describe('deleteKey', () => {
    it('should delete a key', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(null, { status: 204 }),
        );

      await deleteKey('keytodeleted');

      expect(fetchSpy).toHaveBeenCalledWith('/api/keytodeleted', {
        method: 'DELETE',
      });
    });

    it('should throw ApiError with 404 status when key not found', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 404 }),
      );

      await expect(deleteKey('nonexistent')).rejects.toMatchObject<ApiError>({
        status: 404,
        message: 'Key "nonexistent" not found',
      });
    });

    it('should throw ApiError on other HTTP errors', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValueOnce(
        new Response(null, { status: 500 }),
      );

      await expect(deleteKey('key')).rejects.toMatchObject<Partial<ApiError>>({
        status: 0,
        message: expect.stringContaining('HTTP 500'),
      });
    });

    it('should throw ApiError on fetch failure', async () => {
      vi.spyOn(global, 'fetch').mockRejectedValueOnce(
        new Error('Lost connection'),
      );

      await expect(deleteKey('key')).rejects.toMatchObject<Partial<ApiError>>({
        status: 0,
        message: 'Lost connection',
      });
    });

    it('should encode special characters in key', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(null, { status: 204 }),
        );

      await deleteKey('file.txt');

      expect(fetchSpy).toHaveBeenCalledWith('/api/file.txt', {
        method: 'DELETE',
      });
    });

    it('should handle keys with slashes', async () => {
      const fetchSpy = vi
        .spyOn(global, 'fetch')
        .mockResolvedValueOnce(
          new Response(null, { status: 204 }),
        );

      await deleteKey('path/to/key');

      expect(fetchSpy).toHaveBeenCalledWith('/api/path%2Fto%2Fkey', {
        method: 'DELETE',
      });
    });
  });
});
