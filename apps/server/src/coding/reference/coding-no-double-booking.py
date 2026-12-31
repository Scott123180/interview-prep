def canAttendAll(meetings):
    meetings = sorted(meetings)
    for a, b in zip(meetings, meetings[1:]):
        if b[0] < a[1]:
            return False
    return True
