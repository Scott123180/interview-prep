// Test harness for coding rounds in Go (033 research R5).
//
// Built with the person's solution.go and the generated call.go and nodes.go inside the run's
// container. Reads {"fn", "tests"} from stdin and calls the function once per test through
// ipharness_call(). Each result is one line on stdout, "@@<NONCE> <json>" with the value as JSON;
// the server compares it. The container is the isolation boundary (docs/decisions.md D-523,
// D-525). ListNode and TreeNode (034) are declared in nodes.go unless the solution declares its
// own; call.go builds them from arrays and returned nodes are written back as arrays.
//
// The solution shares this package, and Go lets no package-level name repeat a file's import
// name, so every import and top-level name here starts with ipharness_ (038): a solution may
// declare json, fmt, os, call or any other name.
package main

import (
	ipharness_json "encoding/json"
	ipharness_fmt "fmt"
	ipharness_io "io"
	ipharness_os "os"
	ipharness_reflect "reflect"
	ipharness_regexp "regexp"
	ipharness_debug "runtime/debug"
	ipharness_time "time"
)

const ipharness_stdoutMax = 4096
const ipharness_nodeMax = 100000

// ipharness_nodeLimit is the panic value when a returned list or tree is too large or loops.
type ipharness_nodeLimit string

func ipharness_list(values []int) *ListNode {
	var head *ListNode
	for i := len(values) - 1; i >= 0; i-- {
		head = &ListNode{Val: values[i], Next: head}
	}
	return head
}

// ipharness_tree builds a tree from its level order, with null for a missing child.
func ipharness_tree(values []*int) *TreeNode {
	if len(values) == 0 || values[0] == nil {
		return nil
	}
	root := &TreeNode{Val: *values[0]}
	queue := []*TreeNode{root}
	i := 1
	for q := 0; q < len(queue) && i < len(values); q++ {
		for _, side := range []**TreeNode{&queue[q].Left, &queue[q].Right} {
			if i < len(values) && values[i] != nil {
				*side = &TreeNode{Val: *values[i]}
				queue = append(queue, *side)
			}
			i++
		}
	}
	return root
}

func ipharness_lists(values [][]int) []*ListNode {
	out := make([]*ListNode, len(values))
	for i, v := range values {
		out[i] = ipharness_list(v)
	}
	return out
}

func ipharness_trees(values [][]*int) []*TreeNode {
	out := make([]*TreeNode, len(values))
	for i, v := range values {
		out[i] = ipharness_tree(v)
	}
	return out
}

func ipharness_listValues(head *ListNode) []any {
	out := []any{}
	for n := head; n != nil; n = n.Next {
		if len(out) >= ipharness_nodeMax {
			panic(ipharness_nodeLimit(ipharness_fmt.Sprintf("The returned list has a cycle or more than %d nodes.", ipharness_nodeMax)))
		}
		out = append(out, n.Val)
	}
	return out
}

func ipharness_treeValues(root *TreeNode) []any {
	out := []any{}
	queue := []*TreeNode{root}
	for q := 0; q < len(queue); q++ {
		if len(queue) > 2*ipharness_nodeMax+1 {
			panic(ipharness_nodeLimit(ipharness_fmt.Sprintf("The returned tree has a cycle or more than %d nodes.", ipharness_nodeMax)))
		}
		if queue[q] == nil {
			out = append(out, nil)
			continue
		}
		out = append(out, queue[q].Val)
		queue = append(queue, queue[q].Left, queue[q].Right)
	}
	for len(out) > 0 && out[len(out)-1] == nil {
		out = out[:len(out)-1]
	}
	return out
}

var ipharness_solutionLine = ipharness_regexp.MustCompile(`solution\.go:(\d+)`)

type ipharness_harnessConfig struct {
	Tests [][]ipharness_json.RawMessage `json:"tests"`
}

// ipharness_normalize turns a result into plain JSON values: nil slices and maps become empty, map keys strings.
func ipharness_normalize(v ipharness_reflect.Value) any {
	if v.IsValid() && v.Kind() == ipharness_reflect.Pointer && !v.IsNil() {
		switch n := v.Interface().(type) {
		case *ListNode:
			return ipharness_listValues(n)
		case *TreeNode:
			return ipharness_treeValues(n)
		}
	}
	switch v.Kind() {
	case ipharness_reflect.Invalid:
		return nil
	case ipharness_reflect.Pointer, ipharness_reflect.Interface:
		if v.IsNil() {
			return nil
		}
		return ipharness_normalize(v.Elem())
	case ipharness_reflect.Slice, ipharness_reflect.Array:
		out := make([]any, 0, v.Len())
		for i := 0; i < v.Len(); i++ {
			out = append(out, ipharness_normalize(v.Index(i)))
		}
		return out
	case ipharness_reflect.Map:
		out := make(map[string]any, v.Len())
		for _, k := range v.MapKeys() {
			out[ipharness_fmt.Sprint(k.Interface())] = ipharness_normalize(v.MapIndex(k))
		}
		return out
	case ipharness_reflect.Bool, ipharness_reflect.String, ipharness_reflect.Int, ipharness_reflect.Int8, ipharness_reflect.Int16, ipharness_reflect.Int32, ipharness_reflect.Int64,
		ipharness_reflect.Uint, ipharness_reflect.Uint8, ipharness_reflect.Uint16, ipharness_reflect.Uint32, ipharness_reflect.Uint64, ipharness_reflect.Float32, ipharness_reflect.Float64:
		return v.Interface()
	default:
		return ipharness_fmt.Sprintf("%v", v.Interface())
	}
}

func ipharness_cut(text string, max int) string {
	if len(text) > max {
		return text[:max] + "\n… (output cut)"
	}
	return text
}

// ipharness_runTest calls the solution with stdout and stderr sent to a scratch file, and recovers a panic.
func ipharness_runTest(args []ipharness_json.RawMessage) (value any, failure string, printed string, ms float64) {
	scratch, err := ipharness_os.CreateTemp("/tmp", "out-")
	if err != nil {
		return nil, "the harness could not capture output: " + err.Error(), "", 0
	}
	defer ipharness_os.Remove(scratch.Name())
	realOut, realErr := ipharness_os.Stdout, ipharness_os.Stderr
	ipharness_os.Stdout, ipharness_os.Stderr = scratch, scratch
	start := ipharness_time.Now()
	func() {
		defer func() {
			r := recover()
			if limit, ok := r.(ipharness_nodeLimit); ok {
				failure = string(limit)
				return
			}
			if r != nil {
				failure = ipharness_fmt.Sprintf("panic: %v", r)
				if m := ipharness_solutionLine.FindAllStringSubmatch(string(ipharness_debug.Stack()), -1); len(m) > 0 {
					failure += " (line " + m[0][1] + ")"
				}
			}
		}()
		result, callErr := ipharness_call(args)
		if callErr != nil {
			failure = "The test's arguments could not be read: " + callErr.Error()
			return
		}
		value = ipharness_normalize(ipharness_reflect.ValueOf(result))
	}()
	ms = float64(ipharness_time.Since(start).Microseconds()) / 1000
	ipharness_os.Stdout, ipharness_os.Stderr = realOut, realErr
	scratch.Seek(0, ipharness_io.SeekStart)
	data, _ := ipharness_io.ReadAll(ipharness_io.LimitReader(scratch, ipharness_stdoutMax+1))
	scratch.Close()
	return value, failure, ipharness_cut(string(data), ipharness_stdoutMax), ms
}

func main() {
	ipharness_debug.SetMaxStack(256 << 20)
	nonce := ipharness_os.Getenv("NONCE")
	out := ipharness_os.Stdout
	emit := func(payload map[string]any) {
		line, err := ipharness_json.Marshal(payload)
		if err != nil {
			payload["value"] = ipharness_fmt.Sprintf("%v", payload["value"])
			line, _ = ipharness_json.Marshal(payload)
		}
		ipharness_fmt.Fprintf(out, "@@%s %s\n", nonce, line)
	}
	var config ipharness_harnessConfig
	if err := ipharness_json.NewDecoder(ipharness_os.Stdin).Decode(&config); err != nil {
		emit(map[string]any{"load": "The harness could not read its tests: " + err.Error()})
		return
	}
	for i, args := range config.Tests {
		value, failure, printed, ms := ipharness_runTest(args)
		line := map[string]any{"i": i, "stdout": printed, "error": nil, "ms": ms}
		if failure != "" {
			line["error"] = failure
		} else {
			line["value"] = value
		}
		emit(line)
	}
}
