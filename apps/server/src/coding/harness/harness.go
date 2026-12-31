// Test harness for coding rounds in Go (033 research R5).
//
// Built with the person's solution.go and the generated call.go inside the run's container. Reads
// {"fn", "tests"} from stdin and calls the function once per test through call(). Each result is one
// line on stdout, "@@<NONCE> <json>" with the value as JSON; the server compares it. The container
// is the isolation boundary (docs/decisions.md D-523, D-525). ListNode and TreeNode (034) are
// defined here; call.go builds them from arrays and returned nodes are written back as arrays.
package main

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"reflect"
	"regexp"
	"runtime/debug"
	"time"
)

const ipharness_stdoutMax = 4096
const ipharness_nodeMax = 100000

type ListNode struct {
	Val  int
	Next *ListNode
}

type TreeNode struct {
	Val   int
	Left  *TreeNode
	Right *TreeNode
}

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
			panic(ipharness_nodeLimit(fmt.Sprintf("The returned list has a cycle or more than %d nodes.", ipharness_nodeMax)))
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
			panic(ipharness_nodeLimit(fmt.Sprintf("The returned tree has a cycle or more than %d nodes.", ipharness_nodeMax)))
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

var ipharness_solutionLine = regexp.MustCompile(`solution\.go:(\d+)`)

type ipharness_harnessConfig struct {
	Tests [][]json.RawMessage `json:"tests"`
}

// ipharness_normalize turns a result into plain JSON values: nil slices and maps become empty, map keys strings.
func ipharness_normalize(v reflect.Value) any {
	if v.IsValid() && v.Kind() == reflect.Pointer && !v.IsNil() {
		switch n := v.Interface().(type) {
		case *ListNode:
			return ipharness_listValues(n)
		case *TreeNode:
			return ipharness_treeValues(n)
		}
	}
	switch v.Kind() {
	case reflect.Invalid:
		return nil
	case reflect.Pointer, reflect.Interface:
		if v.IsNil() {
			return nil
		}
		return ipharness_normalize(v.Elem())
	case reflect.Slice, reflect.Array:
		out := make([]any, 0, v.Len())
		for i := 0; i < v.Len(); i++ {
			out = append(out, ipharness_normalize(v.Index(i)))
		}
		return out
	case reflect.Map:
		out := make(map[string]any, v.Len())
		for _, k := range v.MapKeys() {
			out[fmt.Sprint(k.Interface())] = ipharness_normalize(v.MapIndex(k))
		}
		return out
	case reflect.Bool, reflect.String, reflect.Int, reflect.Int8, reflect.Int16, reflect.Int32, reflect.Int64,
		reflect.Uint, reflect.Uint8, reflect.Uint16, reflect.Uint32, reflect.Uint64, reflect.Float32, reflect.Float64:
		return v.Interface()
	default:
		return fmt.Sprintf("%v", v.Interface())
	}
}

func ipharness_cut(text string, max int) string {
	if len(text) > max {
		return text[:max] + "\n… (output cut)"
	}
	return text
}

// ipharness_runTest calls the solution with stdout and stderr sent to a scratch file, and recovers a panic.
func ipharness_runTest(args []json.RawMessage) (value any, failure string, printed string, ms float64) {
	scratch, err := os.CreateTemp("/tmp", "out-")
	if err != nil {
		return nil, "the harness could not capture output: " + err.Error(), "", 0
	}
	defer os.Remove(scratch.Name())
	realOut, realErr := os.Stdout, os.Stderr
	os.Stdout, os.Stderr = scratch, scratch
	start := time.Now()
	func() {
		defer func() {
			r := recover()
			if limit, ok := r.(ipharness_nodeLimit); ok {
				failure = string(limit)
				return
			}
			if r != nil {
				failure = fmt.Sprintf("panic: %v", r)
				if m := ipharness_solutionLine.FindAllStringSubmatch(string(debug.Stack()), -1); len(m) > 0 {
					failure += " (line " + m[0][1] + ")"
				}
			}
		}()
		result, callErr := call(args)
		if callErr != nil {
			failure = "The test's arguments could not be read: " + callErr.Error()
			return
		}
		value = ipharness_normalize(reflect.ValueOf(result))
	}()
	ms = float64(time.Since(start).Microseconds()) / 1000
	os.Stdout, os.Stderr = realOut, realErr
	scratch.Seek(0, io.SeekStart)
	data, _ := io.ReadAll(io.LimitReader(scratch, ipharness_stdoutMax+1))
	scratch.Close()
	return value, failure, ipharness_cut(string(data), ipharness_stdoutMax), ms
}

func main() {
	debug.SetMaxStack(256 << 20)
	nonce := os.Getenv("NONCE")
	out := os.Stdout
	emit := func(payload map[string]any) {
		line, err := json.Marshal(payload)
		if err != nil {
			payload["value"] = fmt.Sprintf("%v", payload["value"])
			line, _ = json.Marshal(payload)
		}
		fmt.Fprintf(out, "@@%s %s\n", nonce, line)
	}
	var config ipharness_harnessConfig
	if err := json.NewDecoder(os.Stdin).Decode(&config); err != nil {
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
