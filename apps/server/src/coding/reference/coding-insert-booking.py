def insertBooking(calendar, booking):
    s, e = booking
    out = []
    i, n = 0, len(calendar)
    while i < n and calendar[i][1] < s:
        out.append(calendar[i])
        i += 1
    while i < n and calendar[i][0] <= e:
        s = min(s, calendar[i][0])
        e = max(e, calendar[i][1])
        i += 1
    out.append([s, e])
    return out + calendar[i:]
