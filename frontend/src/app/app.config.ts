import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ApolloLink, InMemoryCache } from '@apollo/client/core';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';

import { apiConfig } from './core/config/api.config';
import { SESSION_STORAGE_KEY } from './core/services/auth.service';
import { routes } from './app.routes';

function getStoredToken(): string {
  if (typeof window === 'undefined') {
    return '';
  }

  try {
    const rawValue = window.localStorage.getItem(SESSION_STORAGE_KEY);

    if (!rawValue) {
      return '';
    }

    const parsedValue = JSON.parse(rawValue) as { token?: string };
    return parsedValue.token || '';
  } catch {
    return '';
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    provideApollo(() => {
      const httpLink = inject(HttpLink);

      const authLink = new ApolloLink((operation, forward) => {
        operation.setContext(({ headers = {} }) => ({
          headers: {
            ...headers,
            ...(getStoredToken() ? { Authorization: `Bearer ${getStoredToken()}` } : {})
          }
        }));

        return forward(operation);
      });

      return {
        link: authLink.concat(
          httpLink.create({
            uri: apiConfig.graphqlEndpoint
          })
        ),
        cache: new InMemoryCache(),
        defaultOptions: {
          query: {
            fetchPolicy: 'no-cache'
          },
          watchQuery: {
            fetchPolicy: 'no-cache'
          }
        }
      };
    })
  ]
};
