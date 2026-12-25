# Backdrops

A backdrop is everything around the box on the opening screen: ground, sky, light, whatever lives there. `order.js` names the one in use; `?backdrop=name` tries another.

```js
export default ({ THREE, kit, scene, renderer, calm, box, lid, sun, mats, cam }) => ({
  look: { paper: '#f3c9d3', ink: '#3a1420' }, // page colour (loading, comparison table) and text colour
  update(f) {},                                // every frame while the opening is on screen
});
```

- `scene`: add to it. You own `scene.background`, the ground (it must receive the box's shadow) and may retune `sun`, `scene.environment`, `scene.fog` and the box colours in `mats` (`card`, `gold`, `cocoa`).
- Units are millimetres, y is up, the box stands on y = 0 around the origin, 200 x 72 wide windows, 72 x 200 on phones (`f.W`, `f.D`). The camera is a long 20 degree lens looking down 49 degrees (60 on tall windows) from 600 to 1500 mm, so the ground fills the whole picture.
- `f`: `t`, `dt`, `open` 0..1 (lid), `hover` (index of the last cup pointed at, -1 = none yet) with `hoverK` 0..1, `pointer` x y -1..1, `away` 0..1 (scrolling off), `dive` 0..1 (flying into a cup), `spots` (cup positions), `w` `h` `portrait` `W` `D` `cam`.
- `calm` (reduced motion) means a still picture. Output is tone mapped (Neutral, exposure 1).
- The big title sits top left, a sentence next to or under it, names on or under the box: keep the ground quiet and in contrast there.
