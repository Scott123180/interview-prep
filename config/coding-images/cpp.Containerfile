# C++ for coding runs (033, D-522): Alpine 3.22 with g++ and a precompiled <bits/stdc++.h>, so a run
# compiles in about 0.8 s instead of 2.2 s. Runs compile with exactly these flags: -std=c++20 -O1.
FROM docker.io/library/alpine@sha256:49340b346798875b5592e5d420241f2f9cfba5f47e62ebb1446a1b34734e898f
RUN apk add --no-cache g++ \
 && mkdir -p /opt/pch/bits \
 && g++ -std=c++20 -O1 -x c++-header "$(find /usr/include/c++ -path '*bits/stdc++.h' | head -1)" -o /opt/pch/bits/stdc++.h.gch \
 && chmod -R a+rX /opt/pch
