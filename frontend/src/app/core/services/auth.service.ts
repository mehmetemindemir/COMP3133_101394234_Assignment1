import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo, gql } from 'apollo-angular';
import { map, Observable, tap } from 'rxjs';

import { AuthPayload, Session } from '../models/auth.models';

export const SESSION_STORAGE_KEY = 'comp3133.assignment2.session';

const LOGIN_QUERY = gql`
  query Login($usernameOrEmail: String!, $password: String!) {
    login(usernameOrEmail: $usernameOrEmail, password: $password) {
      success
      message
      token
      error
      user {
        id
        username
        email
        created_at
        updated_at
      }
    }
  }
`;

const SIGNUP_MUTATION = gql`
  mutation Signup($input: SignupInput!) {
    signup(input: $input) {
      success
      message
      error
      user {
        id
        username
        email
        created_at
        updated_at
      }
    }
  }
`;

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly sessionState = signal<Session | null>(this.readStoredSession());

  readonly currentUser = computed(() => this.sessionState()?.user ?? null);
  readonly token = computed(() => this.sessionState()?.token ?? '');
  readonly isAuthenticated = computed(() => Boolean(this.sessionState()?.token));

  login(usernameOrEmail: string, password: string): Observable<Session> {
    return this.apollo
      .query<{ login: AuthPayload }>({
        query: LOGIN_QUERY,
        variables: {
          usernameOrEmail,
          password
        },
        fetchPolicy: 'no-cache'
      })
      .pipe(
        map(({ data }) => {
          const payload = data?.login;

          if (!payload || !payload.success || !payload.token || !payload.user) {
            throw new Error(payload?.error || payload?.message || 'Login failed');
          }

          return {
            token: payload.token,
            user: payload.user
          };
        }),
        tap((session) => this.setSession(session))
      );
  }

  signup(input: { username: string; email: string; password: string }): Observable<void> {
    return this.apollo
      .mutate<{ signup: AuthPayload }>({
        mutation: SIGNUP_MUTATION,
        variables: { input }
      })
      .pipe(
        map(({ data }) => {
          const payload = data?.signup;

          if (!payload?.success) {
            throw new Error(payload?.error || payload?.message || 'Signup failed');
          }
        })
      );
  }

  logout(): void {
    this.sessionState.set(null);

    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }

    this.router.navigate(['/login']);
  }

  private setSession(session: Session): void {
    this.sessionState.set(session);

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  }

  private readStoredSession(): Session | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const rawValue = window.localStorage.getItem(SESSION_STORAGE_KEY);

    if (!rawValue) {
      return null;
    }

    try {
      return JSON.parse(rawValue) as Session;
    } catch {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
  }
}
