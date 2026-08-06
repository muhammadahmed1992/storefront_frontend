import Container from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";

export default function QuoteRequestBanner() {
  return (
    <section className="py-5">
      <Container>
        <Reveal amount={0.15}>
          <article
          className="bg-primary-100 p-3 lg:p-6 rounded-base my-6 bg-cover"
          style={{ backgroundImage: "url(/images/banners/office.png)" }}
        >
          <div className="flex justify-between">
            <div className="p-5 max-w-100">
              <h2 className="mb-4 lg:text-3xl">
                An easy way to send <br /> requests to all suppliers
              </h2>
              <p className="mb-5 text-lg text-secondary">
                Lorem ipsum dolor sit amet, consectetur adipisicing elit, sed do
                eiusmod tempor incididunt.
              </p>
            </div>

            <article className="card lg:w-1/3 shadow-card">
              <form className="card-body">
                <h5 className="mb-4">Send quote to suppliers</h5>
                <div className="mb-4">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="What item you need?"
                  />
                </div>
                <div className="mb-4">
                  <textarea
                    className="form-control min-h-20"
                    placeholder="Type more details"
                    rows={3}
                  />
                </div>
                <div className="mb-4 flex gap-2 max-w-62.5">
                  <input type="number" className="form-control" placeholder="Qty" />
                  <select className="form-select" defaultValue="">
                    <option value="">Litres</option>
                    <option value="kgs">Kgs</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary">
                  Send inquiry
                </button>
              </form>
            </article>
          </div>
          </article>
        </Reveal>
      </Container>
    </section>
  );
}
