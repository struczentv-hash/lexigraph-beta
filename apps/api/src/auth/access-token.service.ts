import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import {
  Injectable,
  InternalServerErrorException,
  OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";

export interface AccessTokenClaims {
  sub: string;
  sid: string;
  iat: number;
  exp: number;
  iss: "lexigraph-api";
  aud: "lexigraph-client";
}

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

@Injectable()
export class AccessTokenService implements OnModuleInit {
  onModuleInit(): void {
    // Fail fast before the HTTP server starts accepting requests.
    this.getSecret();
  }

  sign(userId: string, sessionId: string): {
    token: string;
    expiresIn: number;
  } {
    const secret = this.getSecret();
    const now = Math.floor(Date.now() / 1000);
    const header = this.encode({ alg: "HS256", typ: "JWT" });
    const payload: AccessTokenClaims = {
      sub: userId,
      sid: sessionId,
      iat: now,
      exp: now + ACCESS_TOKEN_TTL_SECONDS,
      iss: "lexigraph-api",
      aud: "lexigraph-client",
    };
    const body = this.encode(payload);
    const unsigned = `${header}.${body}`;
    const signature = createHmac("sha256", secret)
      .update(unsigned)
      .digest("base64url");
    return { token: `${unsigned}.${signature}`, expiresIn: ACCESS_TOKEN_TTL_SECONDS };
  }

  verify(token: string): AccessTokenClaims {
    const secret = this.getSecret();
    const parts = token.split(".");
    if (parts.length !== 3) {
      throw new UnauthorizedException("Invalid access token.");
    }

    const [headerPart, payloadPart, signaturePart] = parts;
    let header: unknown;
    let payload: unknown;
    try {
      header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8"));
      payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
    } catch {
      throw new UnauthorizedException("Invalid access token.");
    }

    if (
      typeof header !== "object" ||
      header === null ||
      (header as { alg?: unknown }).alg !== "HS256" ||
      (header as { typ?: unknown }).typ !== "JWT"
    ) {
      throw new UnauthorizedException("Invalid access token.");
    }

    const expected = createHmac("sha256", secret)
      .update(`${headerPart}.${payloadPart}`)
      .digest();
    const supplied = Buffer.from(signaturePart, "base64url");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      throw new UnauthorizedException("Invalid access token.");
    }

    if (typeof payload !== "object" || payload === null) {
      throw new UnauthorizedException("Invalid access token.");
    }
    const claims = payload as Partial<AccessTokenClaims>;
    const now = Math.floor(Date.now() / 1000);
    if (
      typeof claims.sub !== "string" ||
      typeof claims.sid !== "string" ||
      typeof claims.iat !== "number" ||
      typeof claims.exp !== "number" ||
      claims.exp <= now ||
      claims.iat > now + 60 ||
      claims.iss !== "lexigraph-api" ||
      claims.aud !== "lexigraph-client"
    ) {
      throw new UnauthorizedException("Invalid or expired access token.");
    }
    return claims as AccessTokenClaims;
  }

  private getSecret(): string {
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
      throw new InternalServerErrorException(
        "JWT_ACCESS_SECRET must be configured with at least 32 bytes.",
      );
    }
    return secret;
  }

  private encode(value: object): string {
    return Buffer.from(JSON.stringify(value)).toString("base64url");
  }
}
