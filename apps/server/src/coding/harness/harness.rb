# Test harness for coding rounds in Ruby (033 research R5).
#
# Runs inside the run's container. Reads {"fn", "tests"} from stdin, loads solution.rb from this
# folder and calls the method once per test. Each result is one line on stdout,
# "@@<NONCE> <json>" with the value as JSON; the server compares it. The container is the
# isolation boundary (docs/decisions.md D-523, D-525).
require 'json'
require 'set'
require 'stringio'

# The harness's names live in a module, so the person's own methods (normalize, emit…) cannot replace them.
module IpHarness
  module_function

  STDOUT_MAX = 4096
  SOLUTION = File.join(__dir__, 'solution.rb')
  CONFIG = JSON.parse($stdin.read)
  NONCE = ENV.fetch('NONCE')
  REAL_STDOUT = $stdout

  def emit(payload)
    REAL_STDOUT.write("@@#{NONCE} #{JSON.generate(payload)}\n")
    REAL_STDOUT.flush
  end

  def normalize(value)
    case value
    when Array then value.map { |v| normalize(v) }
    when Set then value.map { |v| normalize(v) }.sort_by { |v| JSON.generate(v) }
    when Hash then value.to_h { |k, v| [k.to_s, normalize(v)] }
    when Symbol then value.to_s
    when nil, true, false, Integer, String then value
    when Float then value.finite? ? value : value.to_s
    else value.inspect
    end
  end

  def describe(error)
    line = (error.backtrace || []).find { |l| l.start_with?(SOLUTION) || l.start_with?('solution.rb') }
    where = line && line[/:(\d+)/, 1] ? " (line #{line[/:(\d+)/, 1]})" : ''
    message = "#{error.class}: #{error.message}"
    message = "#{message[0, 999]}…" if message.length > 1000
    message + where
  end

  def captured_text(io)
    text = io.string
    text.length > STDOUT_MAX ? "#{text[0, STDOUT_MAX]}\n… (output cut)" : text
  end
end

begin
  load IpHarness::SOLUTION
  name = IpHarness::CONFIG['fn']
  raise NameError, "Define a method named #{name} at the top level of your code." unless Object.private_method_defined?(name) || Object.method_defined?(name)
rescue NameError => e
  IpHarness.emit({ load: e.message.start_with?('Define a method') ? e.message : IpHarness.describe(e) })
  exit 0
rescue ScriptError, StandardError => e
  IpHarness.emit({ load: IpHarness.describe(e) })
  exit 0
end

IpHarness::CONFIG['tests'].each_with_index do |args, i|
  io = StringIO.new
  $stdout = io
  started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
  value = nil
  error = nil
  begin
    value = IpHarness.normalize(send(IpHarness::CONFIG['fn'], *Marshal.load(Marshal.dump(args))))
  rescue Exception => e # rubocop:disable Lint/RescueException - the person's code may raise anything
    error = e
  ensure
    $stdout = IpHarness::REAL_STDOUT
  end
  ms = ((Process.clock_gettime(Process::CLOCK_MONOTONIC) - started) * 1000).round(3)
  line = { i: i, stdout: IpHarness.captured_text(io), error: error ? IpHarness.describe(error) : nil, ms: ms }
  line[:value] = value unless error
  IpHarness.emit(line)
end
