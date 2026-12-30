import { getFood } from "@/lib/content";

export default function FoodPage() {
  const places = getFood();
  const islands = [...new Set(places.map((place) => place.island))];
  return (
    <main className="page paper" id="food">
      <p className="section-kicker">Food</p>
      <h1>Vegetarian-friendly</h1>
      <p className="lede">Short list per island. Links open Maps.</p>
      {islands.map((island) => (
        <section key={island}>
          <h2>{island}</h2>
          <div className="card-grid">
            {places.filter((place) => place.island === island).map((place) => (
              <article className="card" key={place.name}>
                <p className="caption">{place.area}</p>
                <h3>{place.name}</h3>
                <p>{place.notes}</p>
                <p className="stop-links">
                  <a className="maps" href={place.link} target="_blank" rel="noreferrer">Open in Maps</a>
                </p>
              </article>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
