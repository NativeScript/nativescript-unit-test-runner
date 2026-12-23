import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NativeScriptVitestCoordinator } from './coordinator.js';
import {
  createFoundationWebSocket,
  isFoundationWebSocketAvailable,
} from './foundation-websocket.js';

type Handler = (...args: unknown[]) => void;

interface FakeTask {
  url: string;
  closeCode: number;
  maximumMessageSize: number;
  resumed: boolean;
  cancelledWith?: number;
  sent: string[];
  pendingReceive?: (message: unknown, error: unknown) => void;
  delegate: Record<string, Handler> & { socket?: unknown };
  valueForKey(key: string): unknown;
  setValueForKey(value: unknown, key: string): void;
  resume(): void;
}

const tasks: FakeTask[] = [];
let invalidated = 0;

const FOUNDATION_GLOBALS = [
  'NSObject',
  'NSURLSessionWebSocketDelegate',
  'NSURLSessionWebSocketTask',
  'NSURLSessionWebSocketMessage',
  'NSURLSession',
  'NSURLSessionConfiguration',
  'NSOperationQueue',
  'NSURL',
] as const;

function installFoundation(): void {
  const globals: Record<string, unknown> = {
    NSObject: {
      extend(methods: Record<string, Handler>) {
        return class {
          socket?: unknown;
          constructor() {
            Object.assign(this, methods);
          }
        };
      },
    },
    NSURLSessionWebSocketDelegate: {},
    NSURLSessionWebSocketTask: {
      prototype: {
        receiveMessageWithCompletionHandler(
          this: FakeTask,
          handler: FakeTask['pendingReceive'],
        ) {
          this.pendingReceive = handler;
        },
        sendMessageCompletionHandler(
          this: FakeTask,
          message: { text: string },
          handler: (error: unknown) => void,
        ) {
          this.sent.push(message.text);
          handler(null);
        },
        cancelWithCloseCodeReason(this: FakeTask, code: number) {
          this.cancelledWith = code;
        },
      },
    },
    NSURLSessionWebSocketMessage: {
      alloc: () => ({ initWithString: (text: string) => ({ text }) }),
    },
    NSURLSession: {
      sessionWithConfigurationDelegateDelegateQueue(
        _configuration: unknown,
        delegate: FakeTask['delegate'],
      ) {
        return {
          webSocketTaskWithURL(url: string): FakeTask {
            const task: FakeTask = {
              url,
              closeCode: 0,
              maximumMessageSize: 1024 * 1024,
              resumed: false,
              sent: [],
              delegate,
              valueForKey(key: string) {
                return (this as unknown as Record<string, unknown>)[key];
              },
              setValueForKey(value: unknown, key: string) {
                (this as unknown as Record<string, unknown>)[key] = value;
              },
              resume() {
                this.resumed = true;
              },
            };
            tasks.push(task);
            return task;
          },
          invalidateAndCancel() {
            invalidated += 1;
          },
        };
      },
    },
    NSURLSessionConfiguration: { defaultSessionConfiguration: {} },
    NSOperationQueue: { mainQueue: {} },
    NSURL: { URLWithString: (url: string) => url },
  };
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { value, configurable: true });
  }
}

function uninstallFoundation(): void {
  for (const name of FOUNDATION_GLOBALS) {
    delete (globalThis as Record<string, unknown>)[name];
  }
}

function open(task: FakeTask): void {
  task.delegate.URLSessionWebSocketTaskDidOpenWithProtocol();
}

describe('Foundation WebSocket transport', () => {
  beforeEach(() => {
    tasks.length = 0;
    invalidated = 0;
    installFoundation();
  });

  afterEach(() => {
    uninstallFoundation();
    vi.unstubAllGlobals();
  });

  it('is only available where NSURLSessionWebSocketTask exists', () => {
    expect(isFoundationWebSocketAvailable()).toBe(true);
    uninstallFoundation();
    expect(isFoundationWebSocketAvailable()).toBe(false);
  });

  it('opens, exchanges text frames, and keeps receiving', () => {
    const socket = createFoundationWebSocket('ws://127.0.0.1:17878');
    const received: unknown[] = [];
    let opened = 0;
    socket.onopen = () => (opened += 1);
    socket.onmessage = (event) => received.push(event.data);
    const [task] = tasks;

    expect(task.resumed).toBe(true);
    expect(socket.readyState).toBe(0);
    expect(() => socket.send('early')).toThrow(/not open/);

    open(task);
    expect(socket.readyState).toBe(1);
    expect(opened).toBe(1);

    socket.send('hello');
    expect(task.sent).toEqual(['hello']);

    task.pendingReceive?.({ string: 'one' }, null);
    task.pendingReceive?.({ string: null }, null);
    task.pendingReceive?.({ string: 'two' }, null);
    expect(received).toEqual(['one', 'two']);
  });

  it('accepts messages as large as the host does', () => {
    createFoundationWebSocket('ws://127.0.0.1:17878');

    expect(tasks[0].maximumMessageSize).toBe(100 * 1024 * 1024);
  });

  it('reports a connection failure before closing', () => {
    const socket = createFoundationWebSocket('ws://127.0.0.1:17878');
    const events: string[] = [];
    socket.onerror = (event) => events.push(`error:${event.message}`);
    socket.onclose = () => events.push('close');

    tasks[0].delegate.URLSessionTaskDidCompleteWithError(null, null, {
      localizedDescription: 'Could not connect to the server.',
    });

    expect(events).toEqual([
      'error:Could not connect to the server.',
      'close',
    ]);
    expect(socket.readyState).toBe(3);
    expect(invalidated).toBe(1);
  });

  it('treats a normal server close as a clean shutdown', () => {
    const socket = createFoundationWebSocket('ws://127.0.0.1:17878');
    const events: string[] = [];
    socket.onerror = () => events.push('error');
    socket.onclose = () => events.push('close');
    const [task] = tasks;
    open(task);

    task.closeCode = 1000;
    task.pendingReceive?.(null, { localizedDescription: 'Socket closed' });
    task.delegate.URLSessionTaskDidCompleteWithError(null, null, {
      localizedDescription: 'Socket closed',
    });

    expect(events).toEqual(['close']);
  });

  it('cancels the task once on close', () => {
    const socket = createFoundationWebSocket('ws://127.0.0.1:17878');
    let closes = 0;
    socket.onclose = () => (closes += 1);
    open(tasks[0]);

    socket.close();
    socket.close();
    tasks[0].delegate.URLSessionWebSocketTaskDidCloseWithCloseCodeReason();

    expect(tasks[0].cancelledWith).toBe(1000);
    expect(closes).toBe(1);
    expect(invalidated).toBe(1);
  });

  it('carries the coordinator when no WebSocket global is installed', async () => {
    // Node 22+ ships a global WebSocket.
    vi.stubGlobal('WebSocket', undefined);
    const coordinator = new NativeScriptVitestCoordinator({
      port: 4321,
      registry: { load: () => undefined },
    });

    const started = coordinator.start();
    expect(tasks.map((task) => task.url)).toEqual(['ws://127.0.0.1:4321']);
    open(tasks[0]);
    await started;

    expect(tasks[0].sent[0]).toContain('hello');
    coordinator.stop();
  });
});
