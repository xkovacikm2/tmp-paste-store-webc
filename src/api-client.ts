/**
 * API client for tmp-paste-store backend
 * Handles communication with /api endpoints
 */

export interface ApiError {
  status: number;
  message: string;
}

export interface KeyEntry {
  key: string;
  value?: string; // populated only on GET /api/{key}
}

/**
 * List all keys in the store
 * GET /api/ returns JSON object like {"key1":"value1","key2":"value2"}
 */
export async function listKeys(): Promise<KeyEntry[]> {
  try {
    const response = await fetch('/api/');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json() as Record<string, unknown>;
    // Convert JSON object to array of keys
    return Object.keys(data).map((key) => ({ key }));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to list keys';
    throw { status: 0, message } as ApiError;
  }
}

/**
 * Get a single key value
 * GET /api/{key} returns plain text response
 */
export async function getKey(key: string): Promise<string> {
  try {
    const response = await fetch(`/api/${encodeURIComponent(key)}`);
    if (!response.ok) {
      if (response.status === 404) {
        throw { status: 404, message: `Key "${key}" not found` } as ApiError;
      }
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.text();
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'status' in error) {
      throw error as ApiError;
    }
    const message = error instanceof Error ? error.message : 'Failed to get key';
    throw { status: 0, message } as ApiError;
  }
}

/**
 * Create a new key
 * POST /api/{key} with plain text value in body
 * Returns 201 on success, 409 if key already exists
 */
export async function createKey(key: string, value: string): Promise<void> {
  try {
    const response = await fetch(`/api/${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
      },
      body: value,
    });
    if (!response.ok) {
      if (response.status === 409) {
        throw { status: 409, message: `Key "${key}" already exists` } as ApiError;
      }
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'status' in error) {
      throw error as ApiError;
    }
    const message = error instanceof Error ? error.message : 'Failed to create key';
    throw { status: 0, message } as ApiError;
  }
}

/**
 * Update an existing key
 * PUT /api/{key} with plain text value in body
 * Preserves original 24h expiry per backend spec
 */
export async function updateKey(key: string, value: string): Promise<void> {
  try {
    const response = await fetch(`/api/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'text/plain',
      },
      body: value,
    });
    if (!response.ok) {
      if (response.status === 404) {
        throw { status: 404, message: `Key "${key}" not found` } as ApiError;
      }
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'status' in error) {
      throw error as ApiError;
    }
    const message = error instanceof Error ? error.message : 'Failed to update key';
    throw { status: 0, message } as ApiError;
  }
}

/**
 * Delete a key
 * DELETE /api/{key}
 */
export async function deleteKey(key: string): Promise<void> {
  try {
    const response = await fetch(`/api/${encodeURIComponent(key)}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      if (response.status === 404) {
        throw { status: 404, message: `Key "${key}" not found` } as ApiError;
      }
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'status' in error) {
      throw error as ApiError;
    }
    const message = error instanceof Error ? error.message : 'Failed to delete key';
    throw { status: 0, message } as ApiError;
  }
}
