import CartItem from "./CartItem";
import {v4 as uuidv4} from 'uuid'

export default function CartItems({cartItemsArr, removeFromCartHandler, isDrawer, discountByPrice}) {






    



    








	return (
		<>
			<div>
                <ul>
                {
                    cartItemsArr.map((el) => {
                        return <li key={uuidv4()}><CartItem {...el} removeFromCartHandler={removeFromCartHandler} isDrawer={isDrawer} discountPence={discountByPrice?.[el._id]}/></li>
                    })
                }
                </ul>
            </div>
		</>
	);
}
