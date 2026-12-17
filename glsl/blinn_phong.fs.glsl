
uniform vec3 ambientColor;
uniform float kAmbient;

uniform vec3 diffuseColor;
uniform float kDiffuse;

uniform vec3 specularColor;
uniform float kSpecular;
uniform float shininess;

uniform mat4 modelMatrix;

uniform vec3 spherePosition;

// The value of our shared variable is given as the interpolation between normals computed in the vertex shader
// below we can see the shared variable we passed from the vertex shader using the 'in' classifier
in vec3 interpolatedNormal;
in vec3 viewPosition;
in vec3 worldPosition;

float noise(vec3 p) {
    return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

void main() {
    vec3 N = normalize(interpolatedNormal);

    float frequency = 40.0;
    float strength = 0.15;

    vec3 p = worldPosition * frequency;

    vec3 bump = vec3(
        noise(p + vec3(0.01, 0.0, 0.0)) - noise(p),
        noise(p + vec3(0.0, 0.01, 0.0)) - noise(p),
        noise(p + vec3(0.0, 0.0, 0.01)) - noise(p)
    );

    N = normalize(N + strength * bump);

    vec3 L = normalize(spherePosition - worldPosition); // light direction
    vec3 V = normalize(cameraPosition - worldPosition); // view direction
    vec3 H = normalize(L + V); // halfway vector

    vec3 ambient = kAmbient * ambientColor; //ambient

    float diff = max(dot(N, L), 0.0);
    vec3 diffuse = kDiffuse * diff * diffuseColor; // diffuse

    float spec = pow(max(dot(N, H), 0.0), shininess);
    vec3 specular = kSpecular * spec * specularColor; // specular

    if (diff <= 0.0) {
        specular = vec3(0.0);
    }

    vec3 finalColor = ambient + diffuse + specular;

    // HINT: compute the following - light direction, ambient + diffuse + specular component,
    // then set the final color as a combination of these components
    
    gl_FragColor = vec4(finalColor, 1.0);
}
