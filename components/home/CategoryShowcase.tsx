import type { ReactNode } from "react";
import Image from "next/image";
import Container from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { CategoryItem } from "@/lib/home-data";

interface CategoryShowcaseProps {
  title: ReactNode;
  bannerImage: string;
  items: CategoryItem[];
}

/**
 * Card section with a category banner on the left and a bordered
 * grid of product cells on the right. Used for "Home and outdoor"
 * and "Consumer electronics" sections.
 */
export default function CategoryShowcase({
  title,
  bannerImage,
  items,
}: CategoryShowcaseProps) {
  return (
    <section className="pb-5">
      <Container>
        <Reveal amount={0.15}>
          <div className="card overflow-hidden">
          <div className="md:flex">
            <aside
              className="md:w-60 lg:w-70 shrink-0 border-r bg-orange-100 bg-cover"
              style={{ backgroundImage: `url(${bannerImage})` }}
            >
              <header className="p-6">
                <h4 className="mb-4">{title}</h4>
                <a href="#" className="btn btn-default">
                  Explore all
                  <ArrowRightIcon />
                </a>
              </header>
            </aside>

            <ul className="flex flex-wrap flex-1">
              {items.map((item, index) => (
                <li
                  key={index}
                  className="w-1/2 md:w-1/3 lg:w-1/4 border-r border-b"
                >
                  <a href="#" className="p-4 block no-underline text-inherit">
                    <p className="hover:text-primary hover:underline">
                      {item.name}
                    </p>
                    <Image
                      src={item.image}
                      alt={item.name}
                      width={80}
                      height={80}
                      className="w-20 h-20 float-right mb-2"
                    />
                    <p className="text-secondary">
                      From <br /> {item.price}
                    </p>
                  </a>
                </li>
              ))}
            </ul>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
