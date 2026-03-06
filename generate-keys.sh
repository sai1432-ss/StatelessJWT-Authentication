#!/bin/bash

# Create a directory named keys if it doesn't exist
mkdir -p keys

# Generate an RSA-2048 private key and save it to keys/private.pem
openssl genpkey -algorithm RSA -out keys/private.pem -pkeyopt rsa_keygen_bits:2048

# Extract the corresponding public key and save it to keys/public.pem
openssl rsa -pubout -in keys/private.pem -out keys/public.pem

echo "Keys successfully generated in the keys/ directory."