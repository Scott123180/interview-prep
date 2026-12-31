// Test harness for coding rounds in Go (033 research R5).
//
// Built with the person's solution.go and the generated call.go inside the run's container. Reads
// {"fn", "tests"} from stdin and calls the function once per test through call(). Each result is one
// line on stdout, "@@<NONCE> <json>" with the value as JSON; the server compares it. The container
// is the isolation boundary (docs/decisions.md D-523, D-525).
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

var ipharness_solutionLine = regexp.MustCompile(`solution\.go:(\d+)`)

type ipharness_harnessConfig struct {
	Tests [][]json.RawMessage `json:"tests"`
}

// ipharness_normalize turns a result into plain JSON values: nil slices and maps become empty, map keys strings.
func ipharness_normalize(v reflect.Value) any {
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
			if r := recover(); r != nil {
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
