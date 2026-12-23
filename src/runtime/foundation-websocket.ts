import type { NativeScriptWebSocketHandle } from './coordinator.js';

interface NativeError {
  localizedDescription: string;
}

interface NativeWebSocketMessage {
  string: string | null;
}

interface NativeWebSocketTask {
  resume(): void;
  valueForKey(key: string): unknown;
  setValueForKey(value: unknown, key: string): void;
}

interface NativeSession {
  webSocketTaskWithURL(url: unknown): NativeWebSocketTask;
  invalidateAndCancel(): void;
}

interface NativeDelegate {
  socket?: FoundationWebSocket;
}

interface FoundationGlobals {
  NSObject: {
    extend(
      methods: Record<string, (...args: never[]) => void>,
      options: { protocols: unknown[] },
    ): { new (): NativeDelegate };
  };
  NSURLSessionWebSocketDelegate: unknown;
  NSURLSessionWebSocketTask: {
    prototype: {
      receiveMessageWithCompletionHandler(
        handler: (
          message: NativeWebSocketMessage | null,
          error: NativeError | null,
        ) => void,
      ): void;
      sendMessageCompletionHandler(
        message: unknown,
        handler: (error: NativeError | null) => void,
      ): void;
      cancelWithCloseCodeReason(code: number, reason: unknown): void;
    };
  };
  NSURLSessionWebSocketMessage: {
    alloc(): { initWithString(text: string): unknown };
  };
  NSURLSession: {
    sessionWithConfigurationDelegateDelegateQueue(
      configuration: unknown,
      delegate: NativeDelegate,
      queue: unknown,
    ): NativeSession;
  };
  NSURLSessionConfiguration: { defaultSessionConfiguration: unknown };
  NSOperationQueue: { mainQueue: unknown };
  NSURL: { URLWithString(url: string): unknown };
}

const CONNECTING = 0;
const OPEN = 1;
const CLOSED = 3;
const NORMAL_CLOSURE = 1000;
// NSURLSessionWebSocketTask fails the connection on messages over 1 MiB by
// default; this matches the `ws` default the host accepts.
const MAXIMUM_MESSAGE_SIZE = 100 * 1024 * 1024;

function foundation(): FoundationGlobals {
  return globalThis as unknown as FoundationGlobals;
}

/**
 * True on Apple runtimes (iOS 13+, tvOS 13+, visionOS) where
 * NSURLSessionWebSocketTask can carry the coordinator connection without a
 * WebSocket plugin.
 */
export function isFoundationWebSocketAvailable(): boolean {
  return (
    typeof (globalThis as Record<string, unknown>).NSURLSessionWebSocketTask !==
    'undefined'
  );
}

let delegateClass: { new (): NativeDelegate } | undefined;

function foundationDelegateClass(): { new (): NativeDelegate } {
  if (delegateClass) return delegateClass;
  const { NSObject, NSURLSessionWebSocketDelegate } = foundation();
  delegateClass = NSObject.extend(
    {
      URLSessionWebSocketTaskDidOpenWithProtocol(this: NativeDelegate) {
        this.socket?.didOpen();
      },
      URLSessionWebSocketTaskDidCloseWithCloseCodeReason(
        this: NativeDelegate,
      ) {
        this.socket?.didClose();
      },
      URLSessionTaskDidCompleteWithError(
        this: NativeDelegate,
        _session: unknown,
        _task: unknown,
        error: NativeError | null,
      ) {
        this.socket?.didComplete(error);
      },
    },
    { protocols: [NSURLSessionWebSocketDelegate] },
  );
  return delegateClass;
}

class FoundationWebSocket implements NativeScriptWebSocketHandle {
  readyState = CONNECTING;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: { message?: string }) => void) | null = null;
  onclose: (() => void) | null = null;

  // The session retains the native delegate, but the delegate's JS-side
  // `socket` expando only survives while its JS wrapper is reachable, so the
  // socket must hold the delegate strongly.
  private readonly delegate: NativeDelegate;
  private readonly session: NativeSession;
  private readonly task: NativeWebSocketTask;

  constructor(url: string) {
    const native = foundation();
    const Delegate = foundationDelegateClass();
    this.delegate = new Delegate();
    this.delegate.socket = this;
    this.session =
      native.NSURLSession.sessionWithConfigurationDelegateDelegateQueue(
        native.NSURLSessionConfiguration.defaultSessionConfiguration,
        this.delegate,
        native.NSOperationQueue.mainQueue,
      );
    this.task = this.session.webSocketTaskWithURL(
      native.NSURL.URLWithString(url),
    );
    this.task.setValueForKey(MAXIMUM_MESSAGE_SIZE, 'maximumMessageSize');
    this.task.resume();
  }

  send(message: string): void {
    if (this.readyState !== OPEN) {
      throw new Error('NativeScript Vitest socket is not open');
    }
    const native = foundation();
    // Called through the prototype: the task is a private Foundation
    // subclass the runtime may not map back to NSURLSessionWebSocketTask.
    native.NSURLSessionWebSocketTask.prototype.sendMessageCompletionHandler.call(
      this.task,
      native.NSURLSessionWebSocketMessage.alloc().initWithString(message),
      (error) => {
        if (error && this.readyState === OPEN) {
          this.onerror?.({ message: error.localizedDescription });
        }
      },
    );
  }

  close(): void {
    if (this.readyState === CLOSED) return;
    foundation().NSURLSessionWebSocketTask.prototype.cancelWithCloseCodeReason.call(
      this.task,
      NORMAL_CLOSURE,
      null,
    );
    this.didClose();
  }

  didOpen(): void {
    if (this.readyState !== CONNECTING) return;
    this.readyState = OPEN;
    this.onopen?.();
    this.receive();
  }

  didClose(): void {
    if (this.readyState === CLOSED) return;
    this.readyState = CLOSED;
    this.session.invalidateAndCancel();
    this.delegate.socket = undefined;
    this.onclose?.();
  }

  didComplete(error: NativeError | null): void {
    if (error && this.readyState !== CLOSED && !this.closedNormally()) {
      this.onerror?.({ message: error.localizedDescription });
    }
    this.didClose();
  }

  private closedNormally(): boolean {
    return Number(this.task.valueForKey('closeCode')) === NORMAL_CLOSURE;
  }

  private receive(): void {
    if (this.readyState !== OPEN) return;
    foundation().NSURLSessionWebSocketTask.prototype.receiveMessageWithCompletionHandler.call(
      this.task,
      (message, error) => {
        if (this.readyState !== OPEN) return;
        if (error) {
          if (!this.closedNormally()) {
            this.onerror?.({ message: error.localizedDescription });
          }
          this.close();
          return;
        }
        // Binary frames arrive with a null `string`; the wire protocol is text-only.
        if (message?.string != null) this.onmessage?.({ data: message.string });
        this.receive();
      },
    );
  }
}

/**
 * Text-only WebSocket client built on NSURLSessionWebSocketTask, used by the
 * coordinator on Apple runtimes when no global `WebSocket` is installed.
 * Delegate callbacks are delivered on the main queue.
 */
export function createFoundationWebSocket(
  url: string,
): NativeScriptWebSocketHandle {
  return new FoundationWebSocket(url);
}
