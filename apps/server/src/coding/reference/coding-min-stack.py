def runMinStack(ops, values):
    stack = []
    out = []
    for op, v in zip(ops, values):
        if op == "push":
            stack.append((v, min(v, stack[-1][1]) if stack else v))
        elif op == "pop":
            stack.pop()
        elif op == "top":
            out.append(stack[-1][0])
        else:
            out.append(stack[-1][1])
    return out
