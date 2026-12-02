// Brushes for the mini Tilt Brush. Each brush shares one interface:
//   begin(src), move(src, dt), end(), getCount(), rewind(n), simulate(dt)
// src = { tip: Vector3, origin: Vector3, dir: Vector3 }
// state = { color: Color, size: number } is shared with index.html.

import * as THREE from 'three';
import { TubePainter } from './TubePainter.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _v = new THREE.Vector3();
const _c = new THREE.Color();
const ZERO = new THREE.Matrix4().makeScale( 0, 0, 0 );
const UP = new THREE.Vector3( 0, 1, 0 );

function makeInstanced( geometry, max ) {

	const mesh = new THREE.InstancedMesh( geometry, new THREE.MeshLambertMaterial(), max );
	mesh.instanceMatrix.setUsage( THREE.DynamicDrawUsage );
	mesh.setColorAt( 0, new THREE.Color( 1, 1, 1 ) ); // create instanceColor up front (avoids a shader recompile mid-stroke)
	mesh.count = 0;
	mesh.frustumCulled = false; // bounding sphere is cached, so later instances would get culled
	return mesh;

}

// 1. Tube: the original example's TubePainter.
export function makeTubeBrush( scene, state ) {

	const painter = new TubePainter();
	scene.add( painter.mesh );

	return {
		begin( src ) {

			painter.setColor( state.color );
			painter.setSize( state.size );
			painter.moveTo( src.tip );

		},
		move( src ) {

			painter.setColor( state.color );
			painter.setSize( state.size );
			painter.lineTo( src.tip );
			painter.update();

		},
		end() {},
		simulate() {},
		getCount: () => painter.mesh.geometry.drawRange.count,
		rewind: ( n ) => painter.rewind( n ),
		full: () => painter.mesh.geometry.drawRange.count > 990000
	};

}

// 2. Spray: a cloud of small coloured cubes around the tip.
export function makeSprayBrush( scene, state ) {

	const MAX = 20000;
	const mesh = makeInstanced( new THREE.BoxGeometry( 1, 1, 1 ), MAX );
	scene.add( mesh );

	function emit( tip ) {

		const k = Math.min( 12, Math.max( 1, Math.round( 4 * state.size ) ) );
		const radius = 0.04 * state.size;

		for ( let j = 0; j < k && mesh.count < MAX; j ++ ) {

			_v.randomDirection().multiplyScalar( radius * Math.cbrt( Math.random() ) ).add( tip );
			_q.random();
			_s.setScalar( 0.008 * state.size * ( 0.5 + Math.random() ) );
			_m.compose( _v, _q, _s );

			const i = mesh.count ++;
			mesh.setMatrixAt( i, _m );
			mesh.setColorAt( i, _c.copy( state.color ).offsetHSL( 0, 0, ( Math.random() - 0.5 ) * 0.1 ) );

		}

		mesh.instanceMatrix.needsUpdate = true;
		mesh.instanceColor.needsUpdate = true;

	}

	return {
		begin( src ) { emit( src.tip ); },
		move( src ) { emit( src.tip ); },
		end() {},
		simulate() {},
		getCount: () => mesh.count,
		rewind( n ) { mesh.count = n; },
		full: () => mesh.count >= MAX
	};

}

// 3. Launcher: fires paint-balls that fall under gravity and stick as splats.
export function makeLauncherBrush( scene, state, stickTargets ) {

	const MAX = 3000;
	const SPEED = 7;
	const RATE = 0.08; // seconds between shots
	const mesh = makeInstanced( new THREE.IcosahedronGeometry( 1, 1 ), MAX );
	scene.add( mesh );

	const flying = [];
	const raycaster = new THREE.Raycaster();
	let cooldown = 0;

	function fire( src ) {

		if ( mesh.count >= MAX || flying.length > 150 ) return;

		const r = 0.015 * state.size;
		const i = mesh.count ++;
		const pos = src.origin.clone();
		const vel = src.dir.clone().multiplyScalar( SPEED );
		vel.x += ( Math.random() - 0.5 ) * 0.3;
		vel.y += ( Math.random() - 0.5 ) * 0.3;
		vel.z += ( Math.random() - 0.5 ) * 0.3;

		flying.push( { i, pos, vel, r, age: 0 } );
		mesh.setMatrixAt( i, _m.compose( pos, _q.identity(), _s.setScalar( r ) ) );
		mesh.setColorAt( i, state.color );
		mesh.instanceMatrix.needsUpdate = true;
		mesh.instanceColor.needsUpdate = true;

	}

	return {
		begin( src ) {

			cooldown = 0;
			fire( src );

		},
		move( src, dt ) {

			cooldown += dt;
			while ( cooldown >= RATE ) {

				cooldown -= RATE;
				fire( src );

			}

		},
		end() {},
		simulate( dt ) {

			if ( flying.length === 0 ) return;

			for ( let k = flying.length - 1; k >= 0; k -- ) {

				const b = flying[ k ];
				b.age += dt;
				b.vel.y -= 9.8 * dt;

				_v.copy( b.vel ).multiplyScalar( dt );
				const len = _v.length();
				raycaster.set( b.pos, _v.clone().normalize() );
				raycaster.far = len;
				const hit = len > 0 ? raycaster.intersectObjects( stickTargets, false )[ 0 ] : undefined;

				if ( hit ) {

					// stick as a flat splat oriented to the surface
					const n = hit.face.normal.clone().transformDirection( hit.object.matrixWorld );
					_q.setFromUnitVectors( UP, n );
					_s.set( 1.8 * b.r, 0.35 * b.r, 1.8 * b.r );
					mesh.setMatrixAt( b.i, _m.compose( hit.point.addScaledVector( n, 0.002 ), _q, _s ) );
					flying.splice( k, 1 );
					continue;

				}

				b.pos.add( _v );

				if ( b.age > 5 || b.pos.y < - 1 ) {

					mesh.setMatrixAt( b.i, ZERO );
					flying.splice( k, 1 );
					continue;

				}

				mesh.setMatrixAt( b.i, _m.compose( b.pos, _q.identity(), _s.setScalar( b.r ) ) );

			}

			mesh.instanceMatrix.needsUpdate = true;

		},
		getCount: () => mesh.count,
		rewind( n ) {

			mesh.count = n;
			for ( let k = flying.length - 1; k >= 0; k -- ) if ( flying[ k ].i >= n ) flying.splice( k, 1 );

		},
		dropFlying() {

			for ( const b of flying ) mesh.setMatrixAt( b.i, ZERO );
			flying.length = 0;
			mesh.instanceMatrix.needsUpdate = true;

		},
		full: () => mesh.count >= MAX
	};

}
