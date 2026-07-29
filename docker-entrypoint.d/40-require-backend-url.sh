#!/bin/sh
set -e

if [ -z "$BACKEND_URL" ]; then
    echo "ERROR: BACKEND_URL environment variable is not set"
    echo "Please set BACKEND_URL to the backend service URL (e.g., http://backend:8080)"
    exit 1
fi

echo "✓ BACKEND_URL is set: $BACKEND_URL"
