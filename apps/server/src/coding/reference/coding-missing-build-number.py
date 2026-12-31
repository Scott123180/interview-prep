def missingBuild(builds):
    acc = len(builds)
    for i, v in enumerate(builds):
        acc ^= i ^ v
    return acc
