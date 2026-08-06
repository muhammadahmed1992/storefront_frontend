import Image from "next/image";
import Container from "@/components/ui/Container";
import { dealProducts } from "@/lib/home-data";

const countdown = [
  { value: "04", unit: "Days" },
  { value: "12", unit: "Hours" },
  { value: "58", unit: "Min" },
  { value: "02", unit: "Sec" },
];

export default function DealsSection() {
  return (
    <section className="pb-5">
      <Container>
        <div className="card overflow-hidden">
          <div className="md:flex">
            <aside className="lg:w-70 shrink-0 max-lg:border-b">
              <div className="p-6">
                <header className="mb-5">
                  <h4>Deals and offers</h4>
                  <p className="text-secondary">Electronics &amp; Gadgets</p>
                </header>
                <div className="timer mb-5">
                  {countdown.map(({ value, unit }) => (
                    <div key={unit}>
                      <span className="num">{value}</span> <small>{unit}</small>
                    </div>
                  ))}
                </div>
              </div>
            </aside>

            <div className="flex flex-wrap flex-1">
              {dealProducts.map((product, index) => (
                <div
                  key={index}
                  className="w-1/2 sm:w-1/3 md:flex-1 border-l"
                >
                  <figure className="p-2 m-0">
                    <a href="#" className="block">
                      <Image
                        src={product.image}
                        alt={product.name}
                        width={500}
                        height={500}
                        className="rounded-base w-full h-auto"
                      />
                    </a>
                    <div className="px-2 py-3 text-center">
                      <p className="mb-2">
                        <a href="#" className="text-secondary no-underline hover:underline">
                          {product.name}
                        </a>
                      </p>
                      <span className="bg-red-100 text-red px-3 py-1 inline-block rounded-full">
                        {product.discount}
                      </span>
                    </div>
                  </figure>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
