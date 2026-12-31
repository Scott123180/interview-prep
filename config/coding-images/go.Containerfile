# Go for coding runs (033, D-522): golang:1.25-alpine with the standard library pre-compiled into a
# build cache, so a run compiles only the person's code (0.35 s instead of 3.2 s). Runs mount the
# cache read-only; Go still uses it and ignores the failed cache writes.
FROM docker.io/library/golang@sha256:1ae0735f00daffa3aaf1363a5184c0d2dc55c78e3db4ec70241cdac97bf84b59
ENV GOCACHE=/gocache CGO_ENABLED=0 GO111MODULE=off GOFLAGS=-buildvcs=false GOTOOLCHAIN=local
COPY go-warm.go /warm/main.go
RUN cd /warm && go build -o /tmp/warm main.go && rm -rf /warm /tmp/warm && chmod -R a+rX /gocache
