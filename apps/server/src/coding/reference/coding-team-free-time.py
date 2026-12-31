def teamFreeTime(schedules):
    busy = sorted(iv for person in schedules for iv in person)
    out = []
    if not busy:
        return out
    end = busy[0][1]
    for s, e in busy[1:]:
        if s > end:
            out.append([end, s])
        end = max(end, e)
    return out
