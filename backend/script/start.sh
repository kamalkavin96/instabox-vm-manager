  GNU nano 8.4                                                                               start.sh                                                                                        
#!/bin/bash

set -euo pipefail

# Application directory
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$APP_DIR"

# Validate environment file
if [ ! -f ".env" ]; then
    echo "ERROR: .env file not found."
    exit 1
fi

# Load environment variables
set -a
source .env
set +a

# Start Spring Boot
echo "Starting Cloud Manager..."

exec java -jar backend-0.0.1-SNAPSHOT.jar "$@"
