
uniform sampler2D texture;

uniform lowp vec4 tone;

uniform lowp float opacity;
uniform lowp vec4 color;

uniform bool bushY;
uniform bool bushUnder;
uniform float bushSlope;
uniform float bushIntercept;
uniform lowp float bushOpacity;

uniform sampler2D pattern;
uniform int patternBlendType;
uniform lowp float patternOpacity;
uniform bool renderPattern;

uniform bool invert;

varying vec2 v_texCoord;
varying vec2 v_patCoord;

const vec3 lumaF = vec3(.299, .587, .114);
const vec2 repeat = vec2(1, 1);

// for palette swapping via shader

#define Transparent vec4(.0,.0,.0,.0)
#define Tolerance 0.010
//If you feel like your colors should be matching but aren't, increase this number a bit.

uniform sampler2D palTexture;
uniform float paletteId;
uniform vec2 paletteSizeInv;
uniform bool renderPalette;

// = = = = = = = = = = =
// palette swap via shader, thanks PixelatedPope
// = = = = = = = = = = =
vec4 findAltColor(vec4 inCol)
{
    if(inCol.a == 0.) return Transparent;
    
    float dist;
    vec2 testPos;
    vec4 leftCol;
    float limit1 = paletteSizeInv.x * 0.5;
    float limit2 = paletteSizeInv.y * 0.5;
    float limit3 = 1.0 + (limit1);
    float limit4 = 1.0 + (limit2);
    for(float i = limit2; i < limit4; i+=paletteSizeInv.y )
    {
			testPos = vec2(limit1, i);
            leftCol = texture2D( palTexture, testPos);
        
			dist = distance(leftCol, inCol);
            
	        if(dist < Tolerance)
            {
		        testPos = vec2(limit1 + paletteSizeInv.x * floor(paletteId + 1.0), i);
                //return mix(texture2D(palTexture, vec2(testPos.x - paletteSizeInv.x, testPos.y)), texture2D(palTexture, testPos), fract(paletteId));
                return texture2D(palTexture, testPos);
                //return vec4(0, 0, 0, 1);
            }
    }
    return inCol;
}


// = = = = = = = = = = =
// mixing functions, from https://github.com/jamieowen/glsl-blend
// = = = = = = = = = = =

// Normal
vec3 blendNormal(vec3 base, vec3 blend) {
    return blend;
}

vec3 blendNormal(vec3 base, vec3 blend, float opacity) {
    return (blendNormal(base, blend) * opacity + base * (1.0 - opacity));
}

// Add
float blendAdd(float base, float blend) {
    return min(base+blend,1.0);
}

vec3 blendAdd(vec3 base, vec3 blend) {
    return min(base+blend,vec3(1.0));
}

vec3 blendAdd(vec3 base, vec3 blend, float opacity) {
    return (blendAdd(base, blend) * opacity + base * (1.0 - opacity));
}

// Subtract
float blendSubtract(float base, float blend) {
    return max(base-blend,0.0);
}

vec3 blendSubtract(vec3 base, vec3 blend) {
    return max(base-blend,vec3(0.0));
}

vec3 blendSubtract(vec3 base, vec3 blend, float opacity) {
    return (blendSubtract(base, blend) * opacity + base * (1.0 - opacity));
}

// = = = = = = = = = = =

void main()
{
	/* Sample source color */
	vec4 frag = texture2D(texture, v_texCoord);
    
    /* Apply palette change via shader
    if (renderPalette) {
        frag = findAltColor(frag);
    }
    
    /* Apply pattern */
    if (renderPattern) {
        vec4 pattfrag = texture2D(pattern, mod(v_patCoord, repeat));
        if (patternBlendType == 1) {
            frag.rgb =  blendAdd(frag.rgb, pattfrag.rgb, pattfrag.a * patternOpacity);
        }
        else if (patternBlendType == 2) {
            frag.rgb = blendSubtract(frag.rgb, pattfrag.rgb, pattfrag.a * patternOpacity);
        }
        else {
            frag.rgb = blendNormal(frag.rgb, pattfrag.rgb, pattfrag.a * patternOpacity);
        }
    }
	
	/* Apply gray */
	float luma = dot(frag.rgb, lumaF);
	frag.rgb = mix(frag.rgb, vec3(luma), tone.w);
	
	/* Apply tone */
	frag.rgb += tone.rgb;

	/* Apply opacity */
	frag.a *= opacity;
	
	/* Apply color */
	frag.rgb = mix(frag.rgb, color.rgb, color.a);
    
    /* Apply color inversion */
    if (invert) {
        frag.rgb = vec3(1.0 - frag.r, 1.0 - frag.g, 1.0 - frag.b);
    }

	/* Apply bush alpha by mathematical if */
	bool underBush = (float(bushY) * v_texCoord.y + float(!bushY) * v_texCoord.x) <
	                 (bushSlope * (float(bushY) * v_texCoord.x + float(!bushY) * v_texCoord.y) + bushIntercept);
	frag.a *= clamp(bushOpacity + float(underBush == bushUnder), 0.0, 1.0);
	
	gl_FragColor = frag;
}
