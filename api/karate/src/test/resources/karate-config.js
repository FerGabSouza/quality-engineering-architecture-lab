function fn() {
  var env = karate.env || 'local';
  var config = {
    env: env,
    baseUrl:
      karate.properties['shop.baseUrl'] ||
      java.lang.System.getenv('SHOP_BASEURL') ||
      'http://localhost:3000',
    labPassword: java.lang.System.getenv('LAB_USER_PASSWORD') || 'lab-password',
    testData: '../../../test-data',
  };
  karate.configure('connectTimeout', 5000);
  karate.configure('readTimeout', 10000);
  karate.configure('logPrettyResponse', false);
  karate.configure('logModifier', Java.type('lab.karate.SecretMasker').INSTANCE);
  karate.configure('headers', function () {
    return { 'x-request-id': 'karate-' + java.util.UUID.randomUUID() };
  });
  return config;
}
