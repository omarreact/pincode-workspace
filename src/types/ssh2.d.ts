declare module "ssh2" {
  export class Client {
    on(event: "ready", listener: () => void): this;
    on(event: "error", listener: (err: Error) => void): this;
    connect(config: {
      host: string;
      port?: number;
      username: string;
      privateKey: string;
      passphrase?: string;
      readyTimeout?: number;
    }): this;
    exec(command: string, callback: (err: Error | undefined, stream: NodeJS.ReadableStream & { stderr: NodeJS.ReadableStream; on(event: "close", listener: (code: number) => void): void }) => void): void;
    end(): void;
  }
}
