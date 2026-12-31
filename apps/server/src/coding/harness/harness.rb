# Test harness for coding rounds in Ruby (033 research R5).
#
# Runs inside the run's container. Reads {"fn", "tests"} from stdin, loads solution.rb from this
# folder and calls the method once per test. Each result is one line on stdout,
# "@@<NONCE> <json>" with the value as JSON; the server compares it. The container is the
# isolation boundary (docs/decisions.md D-523, D-525). ListNode and TreeNode (034) are top-level
# classes: arguments are built from arrays where "types" says so, and returned nodes are written
# back as arrays.
require 'json'
require 'set'
require 'stringio'

class ListNode
  attr_accessor :val, :next

  def initialize(val = 0, next_node = nil)
    @val = val
    @next = next_node
  end
end

class TreeNode
  attr_accessor :val, :left, :right

  def initialize(val = 0, left = nil, right = nil)
    @val = val
    @left = left
    @right = right
  end
end

# The harness's names live in a module, so the person's own methods (normalize, emit…) cannot replace them.
module IpHarness
  module_function

  STDOUT_MAX = 4096
  NODE_MAX = 100_000

  class NodeLimit < StandardError; end

  def build_list(values)
    values.reverse.reduce(nil) { |nxt, v| ListNode.new(v, nxt) }
  end

  # A tree from its level order, with nil for a missing child.
  def build_tree(values)
    return nil if values.empty?

    root = TreeNode.new(values[0])
    queue = [root]
    i = 1
    queue.each do |node|
      break if i >= values.length

      %i[left right].each do |side|
        if i < values.length && !values[i].nil?
          child = TreeNode.new(values[i])
          node.public_send(:"#{side}=", child)
          queue << child
        end
        i += 1
      end
    end
    root
  end

  def to_argument(value, type)
    case type
    when 'ListNode' then build_list(value)
    when 'TreeNode' then build_tree(value)
    when 'ListNode[]', 'TreeNode[]' then value.map { |v| to_argument(v, type[0..-3]) }
    else value
    end
  end

  def list_values(head)
    values = []
    until head.nil?
      raise NodeLimit, "The returned list has a cycle or more than #{NODE_MAX} nodes." if values.length >= NODE_MAX

      values << head.val
      head = head.next
    end
    values
  end

  def tree_values(root)
    values = []
    queue = [root]
    queue.each do |node|
      raise NodeLimit, "The returned tree has a cycle or more than #{NODE_MAX} nodes." if queue.length > (2 * NODE_MAX) + 1

      if node.nil?
        values << nil
        next
      end
      values << node.val
      queue << node.left << node.right
    end
    values.pop while !values.empty? && values.last.nil?
    values
  end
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
    when ListNode then list_values(value)
    when TreeNode then tree_values(value)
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
    return error.message if error.is_a?(NodeLimit)

    line = (error.backtrace || []).find { |l| l.start_with?(SOLUTION) || l.start_with?('solution.rb') }
    where = line && line[/:(\d+)/, 1] ? " (line #{line[/:(\d+)/, 1]})" : ''
    message = "#{error.class}: #{error.message}"
    message = "#{message[0, 999]}…" if message.length > 1000
    message + where
  end

  NODE_CLASSES = { 'ListNode' => ListNode, 'TreeNode' => TreeNode }.freeze

  # Where the signature returns a node, the value is that node or nil: a plain array does not pass.
  def check_return(value)
    returns = CONFIG['returns']
    return if returns.nil?

    many = returns.end_with?('[]')
    cls = NODE_CLASSES[many ? returns[0..-3] : returns]
    return if cls.nil?

    node = ->(v) { v.nil? || v.is_a?(cls) }
    ok = many ? value.is_a?(Array) && value.all?(&node) : node.call(value)
    wanted = many ? "an Array of #{cls} (nil for no node)" : "a #{cls} (or nil for no node)"
    raise NodeLimit, "Return #{wanted}, not #{value.class}." unless ok
  end

  def arguments(args)
    types = CONFIG['types']
    types ? args.each_with_index.map { |a, i| to_argument(a, types[i]) } : args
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
    result = send(IpHarness::CONFIG['fn'], *IpHarness.arguments(Marshal.load(Marshal.dump(args))))
    IpHarness.check_return(result)
    value = IpHarness.normalize(result)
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
