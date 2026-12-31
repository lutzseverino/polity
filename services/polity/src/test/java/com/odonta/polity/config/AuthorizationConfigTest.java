package com.odonta.polity.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sun.net.httpserver.HttpServer;
import io.github.lutzseverino.cardo.authorization.keycloak.KeycloakAuthorizationClient;
import io.github.lutzseverino.cardo.authorization.keycloak.KeycloakClientCredentialsTokenProvider;
import io.github.lutzseverino.cardo.authorization.keycloak.KeycloakRequestingPartyTokenClient;
import io.github.lutzseverino.cardo.authorization.token.RequestingPartyTokenRequest;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestClient;

class AuthorizationConfigTest {

  @Test
  void authorizationUsesDistinctOutboundCatalogAndRealmAdminCredentials() {
    AuthorizationConfig config = new AuthorizationConfig();
    KeycloakProperties properties =
        new KeycloakProperties(
            "https://keycloak.example.com",
            "odonta",
            "polity-outbound",
            "outbound-secret",
            "polity",
            "catalog-secret",
            "polity-realm-admin",
            "realm-admin-secret");
    RestClient.Builder rest = RestClient.builder();

    KeycloakClientCredentialsTokenProvider outbound =
        config.keycloakClientCredentialsTokenProvider(properties, rest.clone());
    KeycloakClientCredentialsTokenProvider catalog =
        config.polityCatalogTokens(properties, rest.clone());
    KeycloakClientCredentialsTokenProvider realmAdmin =
        config.polityRealmAdminTokens(properties, rest.clone());

    assertThat(clientId(outbound)).isEqualTo("polity-outbound");
    assertThat(clientId(catalog)).isEqualTo("polity");
    assertThat(clientId(realmAdmin)).isEqualTo("polity-realm-admin");

    KeycloakClientCredentialsTokenProvider catalogTokens =
        mock(KeycloakClientCredentialsTokenProvider.class);
    KeycloakClientCredentialsTokenProvider realmAdminTokens =
        mock(KeycloakClientCredentialsTokenProvider.class);
    when(catalogTokens.clientCredentialsToken()).thenReturn("catalog-pat");
    when(realmAdminTokens.clientCredentialsToken()).thenReturn("realm-admin-token");
    KeycloakAuthorizationClient authorization =
        (KeycloakAuthorizationClient)
            config.keycloakAuthorizationClient(
                properties, rest.clone(), catalogTokens, realmAdminTokens);

    assertThat(ReflectionTestUtils.getField(authorization, "resourceServerClientId"))
        .isEqualTo("polity");
    assertThat(token(authorization, "protectionApiToken")).isEqualTo("catalog-pat");
    assertThat(token(authorization, "realmAdminToken")).isEqualTo("realm-admin-token");
  }

  @Test
  void requestsKeycloakTokensAsUrlEncodedForms() throws IOException {
    List<String> contentTypes = new ArrayList<>();
    HttpServer keycloak =
        HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
    keycloak.createContext(
        "/realms/odonta/protocol/openid-connect/token",
        exchange -> {
          contentTypes.add(exchange.getRequestHeaders().getFirst("Content-Type"));
          byte[] token =
              "{\"access_token\":\"token\",\"expires_in\":300}".getBytes(StandardCharsets.UTF_8);
          exchange.getResponseHeaders().add("Content-Type", "application/json");
          exchange.sendResponseHeaders(200, token.length);
          exchange.getResponseBody().write(token);
          exchange.close();
        });
    keycloak.start();
    try {
      String baseUrl =
          "http://"
              + InetAddress.getLoopbackAddress().getHostAddress()
              + ":"
              + keycloak.getAddress().getPort();
      new KeycloakClientCredentialsTokenProvider(
              baseUrl, "odonta", "polity", "secret", RestClient.builder())
          .clientCredentialsToken();
      new KeycloakRequestingPartyTokenClient(baseUrl, "odonta", RestClient.builder())
          .authorize(RequestingPartyTokenRequest.allPermissions("identity-token", "polity"));
    } finally {
      keycloak.stop(0);
    }

    assertThat(contentTypes)
        .hasSize(2)
        .allMatch(type -> type.startsWith("application/x-www-form-urlencoded"));
  }

  private String clientId(KeycloakClientCredentialsTokenProvider provider) {
    return (String) ReflectionTestUtils.getField(provider, "clientId");
  }

  @SuppressWarnings("unchecked")
  private String token(KeycloakAuthorizationClient client, String field) {
    return ((Supplier<String>) ReflectionTestUtils.getField(client, field)).get();
  }
}
