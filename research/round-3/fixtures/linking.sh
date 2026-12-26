#!/usr/bin/env bash
set -eu
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT; cd "$D"
gcc --version | head -1
cat > provider.c <<'EOF'
#include <stdio.h>
int selected(void){return 42;}
const unsigned char unused_bytes[32768]={1};
int unused(void){return unused_bytes[0];}
EOF
cat > main.c <<'EOF'
#include <stdio.h>
extern int selected(void);
int main(void){printf("%d\n", selected());return 0;}
EOF
gcc -O2 -c provider.c -o provider.o; ar rcs libprovider.a provider.o
gcc -O2 main.c libprovider.a -o retained
gcc -O2 -ffunction-sections -fdata-sections -c provider.c -o provider-sections.o
ar rcs libprovider-sections.a provider-sections.o
gcc -O2 -ffunction-sections -fdata-sections -Wl,--gc-sections main.c libprovider-sections.a -o selective
test "$(./retained)" = 42; test "$(./selective)" = 42
nm retained | grep -E ' unused(_bytes)?$'
if nm selective | grep -Eq ' unused(_bytes)?$'; then echo 'Unexpected unused symbol'; exit 1; fi
wc -c retained selective
echo 'PASS same observable output; unused symbols removed by section GC'
